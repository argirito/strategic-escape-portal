import type { Metadata } from 'next'
import { Info } from 'lucide-react'
import { auth, signOut } from '@/auth'
import { db } from '@/db'
import { retreats } from '@/db/schema'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Admin dashboard'
}

const AdminPage = async () => {
  const session = await auth()

  // Cheapest existence check, the invite form requires selecting a retreat,
  // so there's nothing useful to do there without at least one.
  const [someRetreat] = await db.select({ id: retreats.id }).from(retreats).limit(1)
  const hasRetreats = Boolean(someRetreat)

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
          {hasRetreats ? (
            <Button asChild>
              <Link href="/admin/invite">Invite a participant</Link>
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button disabled>Invite a participant</Button>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span tabIndex={0}>
                    <Info className="size-4 text-muted-foreground" />
                  </span>
                </TooltipTrigger>
                <TooltipContent>Create an itinerary first</TooltipContent>
              </Tooltip>
            </div>
          )}
        </CardWrapper>

        <CardWrapper
          title="Itinerary"
          description="Build the day-by-day schedule for this retreat"
        >
          <Button asChild>
            <Link href="/admin/itinerary/itineraries">Create Itinerary</Link>
          </Button>
        </CardWrapper>

        <CardWrapper
          title="Photo gallery"
          description="View and moderate photos shared by a retreat"
        >
          <Button asChild>
            <Link href="/admin/gallery">Open gallery</Link>
          </Button>
        </CardWrapper>

        <CardWrapper
          title="Community"
          description="Chat with a retreat's participants and moderate messages"
        >
          <Button asChild>
            <Link href="/admin/community">Open Community</Link>
          </Button>
        </CardWrapper>
      </div>
    </main>
  )
}

export default AdminPage
