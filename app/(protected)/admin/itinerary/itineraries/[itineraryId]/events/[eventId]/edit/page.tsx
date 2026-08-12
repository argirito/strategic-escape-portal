import type { Metadata } from 'next'
import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { events } from '@/db/schema'
import ItineraryWizard from '../../../../../new/ItineraryWizard'
import { getEventsForRetreat } from '../../../../../new/actions'
import { getAvailableParticipants } from '../../../../../new/participantAvailability'
import { getItineraryData } from '../../../../../new/queries'

type EditEventPageProps = {
  params: Promise<{ itineraryId: string; eventId: string }>
  searchParams: Promise<{ step?: string; linked?: string }>
}

// Dynamic for the same reason as events/new/page.tsx: distinguishes tabs
// open for different retreats. Same duplicated-query tradeoff, accepted
// there for the same reason.
export const generateMetadata = async ({
  params
}: Pick<EditEventPageProps, 'params'>): Promise<Metadata> => {
  const { itineraryId } = await params
  const { retreats } = await getItineraryData(itineraryId)
  const retreat = retreats.find((candidate) => candidate.id === itineraryId)

  return { title: retreat ? `Edit event: ${retreat.name}` : 'Create itinerary' }
}

const EditEventPage = async ({ params, searchParams }: EditEventPageProps) => {
  const { itineraryId, eventId } = await params
  const { step, linked } = await searchParams
  const { retreats, participants, bookingsByParticipant } =
    await getItineraryData(itineraryId)
  const retreat = retreats.find((candidate) => candidate.id === itineraryId) ?? null

  const eventsResult = retreat ? await getEventsForRetreat(retreat.id) : null
  const initialEvents =
    eventsResult?.status === 'success' ? eventsResult.events : []

  // Resolved by the event's own id directly, not by finding it inside
  // initialEvents (retreat-scoped): right after linking a reused event
  // (Feature: event reuse) there are zero participants_events rows for it
  // in this retreat yet, so it wouldn't be in that list until after the
  // first save, this direct lookup exists independently of that.
  const [targetEvent] = await db
    .select({
      id: events.id,
      retreatId: events.retreatId,
      title: events.title,
      description: events.description,
      imageUrl: events.imageUrl,
      isGroupEvent: events.isGroupEvent
    })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1)
  const targetExists = Boolean(targetEvent)

  // True when this event was reused via "Link event". Two signals, needed
  // together: targetEvent.retreatId !== retreat.id is durable (survives any
  // future navigation, including reopening this event much later) but only
  // catches a cross-retreat link, a same-retreat link's retreatId already
  // equals retreat.id and is indistinguishable from a native event by that
  // check alone. linked=1 is the explicit signal the "Link event" click
  // itself sets (see ItineraryWizard.tsx's eventEditUrl calls, which also
  // forward isGroupEventLocked through any Back/Next round trip within one
  // continuous edit session), covering that gap. Locks the isGroupEvent
  // Switch in the participants step, R5's "inherited as-is" isn't just a
  // default, the UI must not let it be silently contradicted. A copied
  // event never hits either signal, it gets a brand new events row with
  // retreatId already set to the current retreat.
  const initialIsGroupEventLocked = Boolean(
    retreat &&
      targetEvent &&
      (targetEvent.retreatId !== retreat.id || linked === '1')
  )

  // A just-linked event legitimately isn't in initialEvents yet for the
  // same reason as above (no bookings in this retreat until the first
  // save), but ItineraryWizard still needs its title/description/imageUrl/
  // isGroupEvent to seed the form correctly, synthesized here with no
  // day/time/assignments since none exist yet in this retreat.
  const initialEventsWithTarget =
    targetEvent && !initialEvents.some((event) => event.id === targetEvent.id)
      ? [
          ...initialEvents,
          {
            id: targetEvent.id,
            title: targetEvent.title,
            description: targetEvent.description,
            imageUrl: targetEvent.imageUrl,
            isGroupEvent: targetEvent.isGroupEvent,
            assignmentCount: 0,
            day: null,
            startTime: null,
            endTime: null
          }
        ]
      : initialEvents

  const initialAvailableParticipants = retreat
    ? await getAvailableParticipants(retreat.id)
    : []

  // A missing target (deleted, or a stale/hand-typed URL) falls back to a
  // blank new-event state on the same retreat rather than an error page,
  // the same place confirmDelete already sends the admin after deleting
  // the event they were actively editing.
  const initialStage = !retreat
    ? ('retreat' as const)
    : !targetExists
      ? ('event' as const)
      : step === 'assign'
        ? ('participants' as const)
        : ('event' as const)

  return (
    <ItineraryWizard
      retreats={retreats}
      participants={participants}
      bookingsByParticipant={bookingsByParticipant}
      initialStage={initialStage}
      initialRetreat={retreat}
      initialEventId={targetExists ? eventId : null}
      initialEvents={initialEventsWithTarget}
      initialAvailableParticipants={initialAvailableParticipants}
      // The re-check on entry (Feature 3.1's QA fix) only applies to
      // /events/new, not to editing an already-scheduled event, blocking
      // edits just because nobody currently reads as "available" would stop
      // an admin from fixing a typo on an event that already has people on
      // it.
      initialCanProceedToEvents={true}
      // The reuse panel only makes sense when creating a brand-new event
      // (see ItineraryWizardEventSection.tsx), never while editing one that
      // already exists.
      initialReusableEvents={[]}
      initialIsGroupEventLocked={initialIsGroupEventLocked}
    />
  )
}

export default EditEventPage
