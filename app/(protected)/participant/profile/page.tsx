import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getWaiverStatus } from '../waiver/actions'
import { getIntakeAnswers } from '../actions'
import { DashboardHeader } from '@/components/layout/DashboardHeader'
import { ProfileForm } from './ProfileForm'

export const metadata: Metadata = {
  title: 'Your profile'
}

// No nav entry to this page yet on purpose: the route exists ahead of
// Feature 13 (Bottom Navigation, still blocked), which will be the one to
// expose the actual tab/link once it lands.
const ProfilePage = async () => {
  // Same defense-in-depth re-check as /participant itself.
  const { accepted } = await getWaiverStatus()
  if (!accepted) {
    redirect('/participant/waiver')
  }

  const intakeAnswers = await getIntakeAnswers()

  return (
    <main className="min-h-screen bg-brand-rose-300 px-4 py-12">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <DashboardHeader title="Your profile" />

        <ProfileForm
          initialPreferredName={intakeAnswers.preferredName}
          initialFlightInfo={intakeAnswers.flightInfo}
        />
      </div>
    </main>
  )
}

export default ProfilePage
