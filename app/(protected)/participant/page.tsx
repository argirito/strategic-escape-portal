import { auth, signOut } from '@/auth'
import { getParticipantItinerary } from './actions'
import ParticipantItineraryCard from './ParticipantItineraryCard'
import { Button } from '@/components/ui/button'

const ParticipantPage = async () => {
  const session = await auth()
  const itinerary = await getParticipantItinerary()

  console.log('*****', itinerary)

  return (
    <main className="min-h-screen bg-brand-rose-300 px-4 py-12">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-heading text-3xl text-foreground">
              Your itinerary
            </h1>
            <p className="text-sm text-muted-foreground">
              Signed in as {session?.user?.email} (participant)
            </p>
          </div>
          <form
            action={async () => {
              'use server'
              await signOut({ redirectTo: '/login' })
            }}
          >
            <Button type="submit" variant="outline">
              Sign out
            </Button>
          </form>
        </div>

        {itinerary.status === 'success' ? (
          <ParticipantItineraryCard
            retreat={itinerary.retreat}
            events={itinerary.events}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            Your itinerary isn&apos;t available yet.
          </p>
        )}
      </div>
    </main>
  )
}

export default ParticipantPage
