import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getIntakeAnswers, getParticipantItinerary } from './actions'
import { getWaiverStatus } from './waiver/actions'
import { IntakeAccordion } from './IntakeAccordion'
import ParticipantItineraryCard from './ParticipantItineraryCard'
import { DashboardHeader } from '@/components/layout/DashboardHeader'

export const metadata: Metadata = {
  title: 'Your itinerary'
}

const ParticipantPage = async () => {
  // Defense-in-depth re-check, mirrors proxy.ts's own reasoning (see that
  // file's comment): if the waiver hasn't been accepted (proxy bypassed, or
  // this page reached some other way), don't show the dashboard.
  const { accepted } = await getWaiverStatus()
  if (!accepted) {
    redirect('/participant/waiver')
  }

  const [itinerary, intakeAnswers] = await Promise.all([
    getParticipantItinerary(),
    getIntakeAnswers()
  ])

  return (
    <main className="min-h-screen bg-brand-rose-300 px-4 pt-4 pb-12 md:pt-12">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        {/* Hidden on mobile: this page's whole header (avatar, email, sign
            out) is now redundant with the Profile tab, reported live by the
            user. Still shown on desktop, where there's no bottom nav (it's
            md:hidden) offering that same path. */}
        <div className="hidden md:block">
          <DashboardHeader title="Your itinerary" />
        </div>

        {/* Same reasoning, also hidden on mobile per "solo debería aparecer
            el itinerario". Only the preferredName/flightInfo subset of this
            actually lives on the Profile tab, the rest (emergency contact,
            medical conditions, special needs, allergies) has no other
            mobile entry point right now, flagged to the user rather than
            silently creating an access gap. */}
        <div className="hidden md:block">
          <IntakeAccordion initialAnswers={intakeAnswers} />
        </div>

        {itinerary.status === 'success' ? (
          <ParticipantItineraryCard
            retreat={itinerary.retreat}
            events={itinerary.events}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            Your itinerary isn&apos;t available yet.
          </p>
        )}
      </div>
    </main>
  )
}

export default ParticipantPage
