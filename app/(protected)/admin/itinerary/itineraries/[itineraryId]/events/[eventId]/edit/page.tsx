import ItineraryWizard from '../../../../../new/ItineraryWizard'
import { getEventsForRetreat } from '../../../../../new/actions'
import { getAvailableParticipants } from '../../../../../new/participantAvailability'
import { getItineraryData } from '../../../../../new/queries'

const EditEventPage = async ({
  params,
  searchParams
}: {
  params: Promise<{ itineraryId: string; eventId: string }>
  searchParams: Promise<{ step?: string }>
}) => {
  const { itineraryId, eventId } = await params
  const { step } = await searchParams
  const { retreats, participants, bookingsByParticipant } =
    await getItineraryData(itineraryId)
  const retreat = retreats.find((candidate) => candidate.id === itineraryId) ?? null

  const eventsResult = retreat ? await getEventsForRetreat(retreat.id) : null
  const initialEvents =
    eventsResult?.status === 'success' ? eventsResult.events : []
  const targetExists = initialEvents.some((event) => event.id === eventId)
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
      initialEvents={initialEvents}
      initialAvailableParticipants={initialAvailableParticipants}
      // The re-check on entry (Feature 3.1's QA fix) only applies to
      // /events/new, not to editing an already-scheduled event, blocking
      // edits just because nobody currently reads as "available" would stop
      // an admin from fixing a typo on an event that already has people on
      // it.
      initialCanProceedToEvents={true}
    />
  )
}

export default EditEventPage
