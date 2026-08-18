import type { Metadata } from 'next'
import { asc } from 'drizzle-orm'
import Link from 'next/link'
import { ArrowLeft, Calendar, Images } from 'lucide-react'
import { db } from '@/db'
import { retreats } from '@/db/schema'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'Photo gallery'
}

// Same "choose a retreat" pattern as ItineraryWizardRetreatSection.tsx,
// reused rather than reinvented, minus its "create a new retreat" form,
// that doesn't apply here. Plain <Link>s, not a client component wizard
// step: there's no multi-step flow to carry state through, picking a
// retreat is the whole page.
const AdminGalleryPage = async () => {
  const retreatRows = await db
    .select()
    .from(retreats)
    .orderBy(asc(retreats.startDate))

  return (
    <main className="min-h-screen bg-brand-rose-300 px-4 py-12">
      <div className="mx-auto flex max-w-xl flex-col gap-8">
        <div className="flex items-center justify-between">
          <h1 className="font-heading text-3xl text-foreground">
            Photo gallery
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
              <Images className="size-4" />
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
                  <Link href={`/admin/gallery/${retreat.id}`}>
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

export default AdminGalleryPage
