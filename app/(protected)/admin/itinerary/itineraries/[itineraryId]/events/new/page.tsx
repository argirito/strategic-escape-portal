import ItineraryWizard from '../../../../new/ItineraryWizard'
import { getEventsForRetreat } from '../../../../new/actions'
import { getAvailableParticipants } from '../../../../new/participantAvailability'
import { getItineraryData } from '../../../../new/queries'

const NewEventPage = async ({
  params
}: {
  params: Promise<{ itineraryId: string }>
}) => {
  const { itineraryId } = await params
  const { retreats, participants, bookingsByParticipant } =
    await getItineraryData()
  const retreat = retreats.find((candidate) => candidate.id === itineraryId) ?? null

  const eventsResult = retreat ? await getEventsForRetreat(retreat.id) : null
  const initialEvents =
    eventsResult?.status === 'success' ? eventsResult.events : []
  const initialAvailableParticipants = retreat
    ? await getAvailableParticipants(retreat.id)
    : []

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
    />
  )
}

export default NewEventPage
