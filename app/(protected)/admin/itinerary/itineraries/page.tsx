import type { Metadata } from 'next'
import ItineraryWizard from '../new/ItineraryWizard'
import { getItineraryData } from '../new/queries'

export const metadata: Metadata = {
  title: 'Create itinerary'
}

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
      initialReusableEvents={[]}
      initialIsGroupEventLocked={false}
    />
  )
}

export default ItinerariesPage
