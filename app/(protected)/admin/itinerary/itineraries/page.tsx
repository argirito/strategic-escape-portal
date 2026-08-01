import ItineraryWizard from '../new/ItineraryWizard'
import { getItineraryData } from '../new/queries'

const ItinerariesPage = async () => {
  const { retreats, participants, bookingsByParticipant } =
    await getItineraryData()

  return (
    <ItineraryWizard
      retreats={retreats}
      participants={participants}
      bookingsByParticipant={bookingsByParticipant}
      initialStage="retreat"
      initialRetreat={null}
      initialEventId={null}
      initialEvents={[]}
      initialAvailableParticipants={[]}
      initialCanProceedToEvents={true}
    />
  )
}

export default ItinerariesPage
