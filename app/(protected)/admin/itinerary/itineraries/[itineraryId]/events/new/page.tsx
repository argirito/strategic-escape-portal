import type { Metadata } from 'next'
import ItineraryWizard from '../../../../new/ItineraryWizard'
import { getEventsForRetreat, getReusableEvents } from '../../../../new/actions'
import {
  getAvailableParticipants,
  hasAssignedParticipant
} from '../../../../new/participantAvailability'
import { getItineraryData } from '../../../../new/queries'

type NewEventPageProps = {
  params: Promise<{ itineraryId: string }>
}

// Dynamic on purpose: this route serves the same "Create Itinerary" wizard
// for whichever retreat itineraryId resolves to, a static title wouldn't
// distinguish two tabs open for two different retreats. Duplicates the
// getItineraryData(itineraryId) call the page body below also makes
// (generateMetadata and the page component are separate invocations), an
// extra lightweight query, not deduped via React.cache() here, out of scope
// for a titles-only change.
export const generateMetadata = async ({
  params
}: NewEventPageProps): Promise<Metadata> => {
  const { itineraryId } = await params
  const { retreats } = await getItineraryData(itineraryId)
  const retreat = retreats.find((candidate) => candidate.id === itineraryId)

  return { title: retreat ? `New event: ${retreat.name}` : 'Create itinerary' }
}

const NewEventPage = async ({ params }: NewEventPageProps) => {
  const { itineraryId } = await params
  const { retreats, participants, bookingsByParticipant } =
    await getItineraryData(itineraryId)
  const retreat = retreats.find((candidate) => candidate.id === itineraryId) ?? null

  const eventsResult = retreat ? await getEventsForRetreat(retreat.id) : null
  const initialEvents =
    eventsResult?.status === 'success' ? eventsResult.events : []

  // Re-checked on every entry to this page, not just once at creation (see
  // the QA fix for Feature 3.1): someone free to add, or this retreat
  // already has at least one participant assigned, either is enough to
  // proceed, a retreat is not "stuck" just because the general pool of free
  // participants later goes to zero.
  const [initialAvailableParticipants, alreadyHasParticipant] = retreat
    ? await Promise.all([
        getAvailableParticipants(retreat.id),
        hasAssignedParticipant(retreat.id)
      ])
    : [[], false]
  const initialCanProceedToEvents =
    initialAvailableParticipants.length > 0 || alreadyHasParticipant

  const reusableEventsResult = retreat
    ? await getReusableEvents('this-retreat', retreat.id)
    : null
  const initialReusableEvents =
    reusableEventsResult?.status === 'success' ? reusableEventsResult.events : []

  return (
    <ItineraryWizard
      retreats={retreats}
      participants={participants}
      bookingsByParticipant={bookingsByParticipant}
      initialStage={retreat ? 'event' : 'retreat'}
      initialRetreat={retreat}
      initialEventId={null}
      initialEvents={initialEvents}
      initialAvailableParticipants={initialAvailableParticipants}
      initialCanProceedToEvents={initialCanProceedToEvents}
      initialReusableEvents={initialReusableEvents}
      initialIsGroupEventLocked={false}
    />
  )
}

export default NewEventPage
