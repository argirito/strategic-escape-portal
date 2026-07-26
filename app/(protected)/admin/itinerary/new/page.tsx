import ItineraryWizard from './ItineraryWizard'
import { getItineraryData } from './queries'

const ItineraryNewPage = async () => {
  const { retreats, participants, bookingsByParticipant } =
    await getItineraryData()

  return (
    <ItineraryWizard
      retreats={retreats}
      participants={participants}
      bookingsByParticipant={bookingsByParticipant}
    />
  )
}

export default ItineraryNewPage
