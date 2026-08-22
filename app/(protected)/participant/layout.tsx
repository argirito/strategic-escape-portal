import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { ParticipantBottomNav } from '@/components/layout/ParticipantBottomNav'
import { ServiceWorkerRegistration } from '@/components/layout/ServiceWorkerRegistration'
import { AnnouncementBell } from '@/components/announcements/AnnouncementBell'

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
      {/* pb-16 clears the fixed bottom nav's height plus its own safe-area
          padding (ParticipantBottomNav self-hides on /participant/waiver,
          the padding staying applied there too is harmless, that page has
          no content near the bottom edge anyway), centralized here instead
          of repeated on every participant page. md:pb-0 since the nav
          itself is mobile-only (md:hidden). */}
      <div className="pb-16 md:pb-0">{children}</div>
      <ParticipantBottomNav />
      <ServiceWorkerRegistration />
      <AnnouncementBell />
    </>
  )
}

export default ParticipantLayout
