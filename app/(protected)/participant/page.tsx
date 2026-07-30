import { auth, signOut } from '@/auth'
import { getParticipantItinerary } from './actions'
import ParticipantItineraryCard from './ParticipantItineraryCard'

const ParticipantPage = async () => {
  const session = await auth()
  const itinerary = await getParticipantItinerary()

  return (
    <main>
      <h1>Your itinerary</h1>
      <p>Signed in as {session?.user?.email} (participant).</p>
      <form
        action={async () => {
          'use server'
          await signOut({ redirectTo: '/login' })
        }}
      >
        <button type="submit">Sign out</button>
      </form>

      {itinerary.status === 'success' ? (
        <ParticipantItineraryCard
          retreat={itinerary.retreat}
          events={itinerary.events}
        />
      ) : (
        <p>Your itinerary isn&apos;t available yet.</p>
      )}
    </main>
  )
}

export default ParticipantPage
