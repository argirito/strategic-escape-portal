import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { ParticipantBottomNav } from '@/components/layout/ParticipantBottomNav'

// Independent of proxy.ts: re-checks the session on every request to this
// subtree so a bypassed proxy (see proxy.ts comment) still can't grant access.
const ParticipantLayout = async ({
  children
}: {
  children: React.ReactNode
}) => {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  if (session.user.role !== 'participant') {
    redirect('/admin')
  }

  return (
    <>
      {/* pb-20 clears the fixed bottom nav's height (ParticipantBottomNav
          self-hides on /participant/waiver, but the padding staying applied
          there too is harmless, that page has no content near the bottom
          edge anyway) plus its own safe-area padding, centralized here
          instead of repeated on every participant page. */}
      <div className="pb-20">{children}</div>
      <ParticipantBottomNav />
    </>
  )
}

export default ParticipantLayout
