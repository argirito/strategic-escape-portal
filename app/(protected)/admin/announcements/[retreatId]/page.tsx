import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { eq } from 'drizzle-orm'
import { ArrowLeft } from 'lucide-react'
import { db } from '@/db'
import { retreats } from '@/db/schema'
import { getAnnouncements } from '../../../announcements/actions'
import { AnnouncementManager } from '@/components/announcements/AnnouncementManager'
import { Button } from '@/components/ui/button'

type AdminAnnouncementsRetreatPageProps = {
  params: Promise<{ retreatId: string }>
}

export const generateMetadata = async ({
  params
}: AdminAnnouncementsRetreatPageProps): Promise<Metadata> => {
  const { retreatId } = await params
  const [retreat] = await db
    .select({ name: retreats.name })
    .from(retreats)
    .where(eq(retreats.id, retreatId))
    .limit(1)

  return { title: retreat ? `Announcements: ${retreat.name}` : 'Announcements' }
}

const AdminAnnouncementsRetreatPage = async ({
  params
}: AdminAnnouncementsRetreatPageProps) => {
  const { retreatId } = await params

  const [retreat] = await db
    .select()
    .from(retreats)
    .where(eq(retreats.id, retreatId))
    .limit(1)

  if (!retreat) notFound()

  const result = await getAnnouncements(retreatId)

  return (
    <main className="min-h-screen bg-brand-rose-300 px-4 py-12">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-heading text-3xl text-foreground">
              {retreat.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              ({retreat.startDate} to {retreat.endDate})
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/admin/announcements">
              <ArrowLeft className="size-4" />
              Back
            </Link>
          </Button>
        </div>

        {result.status === 'success' ? (
          <AnnouncementManager
            retreatId={result.retreatId}
            initialAnnouncements={result.announcements}
          />
        ) : (
          <p className="text-sm text-destructive">{result.message}</p>
        )}
      </div>
    </main>
  )
}

export default AdminAnnouncementsRetreatPage
