import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { getWaiverStatus } from '../waiver/actions'
import { getRetreatPhotos } from '../../gallery/actions'
import { PhotoGallery } from '@/components/gallery/PhotoGallery'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'Photo gallery'
}

const ParticipantGalleryPage = async () => {
  // Same defense-in-depth re-check as the main participant dashboard
  // (page.tsx): mirrors proxy.ts's own reasoning, don't show gallery
  // content if the waiver hasn't been accepted, however this page was
  // reached.
  const { accepted } = await getWaiverStatus()
  if (!accepted) {
    redirect('/participant/waiver')
  }

  const result = await getRetreatPhotos()

  return (
    // Same reasoning as participant/community/page.tsx: fills the screen
    // edge to edge on mobile instead of min-h-screen, accounting for the
    // parent layout's pb-16 bottom-nav clearance (md:pb-0 on desktop, where
    // the nav is hidden).
    <main className="flex h-[calc(100dvh-4rem)] flex-col bg-brand-rose-300 px-4 pt-12 pb-4 md:h-dvh">
      <div className="mx-auto flex w-full max-w-4xl min-h-0 flex-1 flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="font-heading text-3xl text-foreground">
            Photo gallery
          </h1>
          {/* Hidden on mobile: the bottom nav already provides a way back,
              this Back button is only needed on desktop, which has no
              bottom nav (it's md:hidden). */}
          <Button asChild variant="outline" className="hidden md:inline-flex">
            <Link href="/participant">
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
            fullHeight
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            Your photo gallery isn&apos;t available yet.
          </p>
        )}
      </div>
    </main>
  )
}

export default ParticipantGalleryPage
