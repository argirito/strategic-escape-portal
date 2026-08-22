import type { Metadata } from 'next'
import { asc } from 'drizzle-orm'
import Link from 'next/link'
import { ArrowLeft, Bell, Calendar } from 'lucide-react'
import { db } from '@/db'
import { retreats } from '@/db/schema'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'Announcements'
}

// Same "choose a retreat" pattern as Gallery/Community's own admin picker
// pages, reused rather than reinventing the itinerary wizard's multi-step
// active-retreat concept, which doesn't fit a single-page picker like this.
const AdminAnnouncementsPage = async () => {
  const retreatRows = await db
    .select()
    .from(retreats)
    .orderBy(asc(retreats.startDate))

  return (
    <main className="min-h-screen bg-brand-rose-300 px-4 py-12">
      <div className="mx-auto flex max-w-xl flex-col gap-8">
        <div className="flex items-center justify-between">
          <h1 className="font-heading text-3xl text-foreground">
            Announcements
          </h1>
          <Button asChild variant="outline">
            <Link href="/admin">
              <ArrowLeft className="size-4" />
              Back
            </Link>
          </Button>
        </div>

        <CardWrapper
          title={
            <span className="flex items-center gap-2">
              <Bell className="size-4" />
              Choose a retreat
            </span>
          }
          description={retreatRows.length === 0 ? 'No retreats yet.' : undefined}
        >
          {retreatRows.length > 0 && (
            <div className="flex flex-col gap-2">
              {retreatRows.map((retreat) => (
                <Button
                  key={retreat.id}
                  asChild
                  variant="outline"
                  className="justify-start"
                >
                  <Link href={`/admin/announcements/${retreat.id}`}>
                    <Calendar className="size-4" />
                    {retreat.name} ({retreat.startDate} to {retreat.endDate})
                  </Link>
                </Button>
              ))}
            </div>
          )}
        </CardWrapper>
      </div>
    </main>
  )
}

export default AdminAnnouncementsPage
