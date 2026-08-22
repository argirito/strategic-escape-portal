import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { getWaiverStatus } from '../waiver/actions'
import { getCommunityMessages } from '../../community/actions'
import { CommunityThread } from '@/components/community/CommunityThread'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'Community'
}

const ParticipantCommunityPage = async () => {
  // Same defense-in-depth re-check as the main participant dashboard
  // (page.tsx) and the Gallery's own participant page: mirrors proxy.ts's
  // own reasoning, don't show Community content if the waiver hasn't been
  // accepted, however this page was reached.
  const { accepted } = await getWaiverStatus()
  if (!accepted) {
    redirect('/participant/waiver')
  }

  const result = await getCommunityMessages()

  return (
    // Fills the screen edge to edge instead of min-h-screen (fed back
    // directly by the user after seeing the default max-h-[60vh] card leave
    // a lot of empty space below it on mobile). On mobile, the parent
    // layout (participant/layout.tsx) reserves pb-16 (4rem) below this main
    // for the fixed bottom nav, so this main's own height is the viewport
    // minus that reserved strip, not the full dvh, or the page would
    // overflow by 4rem. On desktop that nav is hidden and the parent's
    // reservation drops to md:pb-0, so plain h-dvh applies there instead.
    <main className="flex h-[calc(100dvh-4rem)] flex-col bg-brand-rose-300 px-4 pt-12 pb-4 md:h-dvh">
      <div className="mx-auto flex w-full max-w-4xl min-h-0 flex-1 flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="font-heading text-3xl text-foreground">
            Community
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
          <CommunityThread
            retreatId={result.retreatId}
            initialMessages={result.messages}
            initialHasMore={result.hasMore}
            currentUserId={result.currentUserId}
            isAdmin={result.isAdmin}
            fullHeight
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            Your Community isn&apos;t available yet.
          </p>
        )}
      </div>
    </main>
  )
}

export default ParticipantCommunityPage
