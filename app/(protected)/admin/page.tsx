import { auth, signOut } from '@/auth'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

const AdminPage = async () => {
  const session = await auth()

  return (
    <main className="min-h-screen bg-brand-rose-300 px-4 py-12">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-heading text-3xl text-foreground">
              Admin dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              Signed in as {session?.user?.email} (admin)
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
        <CardWrapper
          title="Participants"
          description="Invite new participants to the retreat"
        >
          <Button asChild>
            <Link href="/admin/invite">Invite a participant</Link>
          </Button>
        </CardWrapper>

        <CardWrapper
          title="Itinerary"
          description="Build the day-by-day schedule for this retreat"
        >
          <Button asChild>
            <Link href="/admin/itinerary/itineraries">Create Itinerary</Link>
          </Button>
        </CardWrapper>
      </div>
    </main>
  )
}

export default AdminPage
