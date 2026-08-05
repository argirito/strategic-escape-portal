import ItineraryWizard from '../../../../new/ItineraryWizard'
import { getEventsForRetreat } from '../../../../new/actions'
import {
  getAvailableParticipants,
  hasAssignedParticipant
} from '../../../../new/participantAvailability'
import { getItineraryData } from '../../../../new/queries'

const NewEventPage = async ({
  params
}: {
  params: Promise<{ itineraryId: string }>
}) => {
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
    />
  )
}

export default NewEventPage
