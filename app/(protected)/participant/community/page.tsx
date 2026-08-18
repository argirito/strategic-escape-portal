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
    <main className="min-h-screen bg-brand-rose-300 px-4 py-12">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <div className="flex items-center justify-between">
          <h1 className="font-heading text-3xl text-foreground">
            Community
          </h1>
          <Button asChild variant="outline">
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
