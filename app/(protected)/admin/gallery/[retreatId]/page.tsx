import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { eq } from 'drizzle-orm'
import { ArrowLeft } from 'lucide-react'
import { db } from '@/db'
import { retreats } from '@/db/schema'
import { getRetreatPhotos } from '../../../gallery/actions'
import { PhotoGallery } from '@/components/gallery/PhotoGallery'
import { Button } from '@/components/ui/button'

type AdminGalleryRetreatPageProps = {
  params: Promise<{ retreatId: string }>
}

export const generateMetadata = async ({
  params
}: AdminGalleryRetreatPageProps): Promise<Metadata> => {
  const { retreatId } = await params
  const [retreat] = await db
    .select({ name: retreats.name })
    .from(retreats)
    .where(eq(retreats.id, retreatId))
    .limit(1)

  return { title: retreat ? `Gallery: ${retreat.name}` : 'Photo gallery' }
}

const AdminGalleryRetreatPage = async ({
  params
}: AdminGalleryRetreatPageProps) => {
  const { retreatId } = await params

  const [retreat] = await db
    .select()
    .from(retreats)
    .where(eq(retreats.id, retreatId))
    .limit(1)

  if (!retreat) notFound()

  const result = await getRetreatPhotos(retreatId)

  return (
    <main className="min-h-screen bg-brand-rose-300 px-4 py-12">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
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
            <Link href="/admin/gallery">
              <ArrowLeft className="size-4" />
              Back
            </Link>
          </Button>
        </div>

        {result.status === 'success' ? (
          <PhotoGallery
            retreatId={result.retreatId}
            days={result.days}
            currentUserId={result.currentUserId}
            isAdmin={result.isAdmin}
          />
        ) : (
          <p className="text-sm text-destructive">{result.message}</p>
        )}
      </div>
    </main>
  )
}

export default AdminGalleryRetreatPage
