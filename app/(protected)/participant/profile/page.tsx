import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth, signOut } from '@/auth'
import { getWaiverStatus } from '../waiver/actions'
import { getIntakeAnswers } from '../actions'
import { AvatarButton } from '@/components/avatar/AvatarButton'
import { Button } from '@/components/ui/button'
import { ProfileForm } from './ProfileForm'

export const metadata: Metadata = {
  title: 'Your profile'
}

// No nav entry to this page yet on purpose: the route exists ahead of
// Feature 13 (Bottom Navigation, still blocked), which will be the one to
// expose the actual tab/link once it lands.
//
// Doesn't reuse DashboardHeader: this page's own header intentionally gives
// the avatar more presence (large, matching the title+subtitle block's
// height) and moves sign out to the bottom, centered, a layout specific to
// this profile page, not the two dashboards that still use DashboardHeader
// unchanged.
const ProfilePage = async () => {
  // Same defense-in-depth re-check as /participant itself.
  const { accepted } = await getWaiverStatus()
  if (!accepted) {
    redirect('/participant/waiver')
  }

  const [session, intakeAnswers] = await Promise.all([
    auth(),
    getIntakeAnswers()
  ])

  return (
    <main className="min-h-screen bg-brand-rose-300 px-4 py-12">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <div className="flex items-stretch gap-4">
          <AvatarButton avatarUrl={session?.user?.image ?? null} size="large" />
          <div className="flex flex-col justify-center">
            <h1 className="font-heading text-3xl text-foreground">
              Your profile
            </h1>
            <p className="text-sm text-muted-foreground">
              Signed in as {session?.user?.email}
            </p>
          </div>
        </div>

        <ProfileForm
          initialPreferredName={intakeAnswers.preferredName}
          initialFlightInfo={intakeAnswers.flightInfo}
        />

        <form
          action={async () => {
            'use server'
            await signOut({ redirectTo: '/login' })
          }}
          className="flex justify-center"
        >
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </div>
    </main>
  )
}

export default ProfilePage
