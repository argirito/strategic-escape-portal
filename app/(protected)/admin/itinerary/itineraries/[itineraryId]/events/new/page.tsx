import ItineraryWizard from '../../../../new/ItineraryWizard'
import { getItineraryData } from '../../../../new/queries'

const NewEventPage = async () => {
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

export default NewEventPage
