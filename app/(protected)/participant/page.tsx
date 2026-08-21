import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getIntakeAnswers, getParticipantItinerary } from './actions'
import { getWaiverStatus } from './waiver/actions'
import { IntakeAccordion } from './IntakeAccordion'
import ParticipantItineraryCard from './ParticipantItineraryCard'
import { Button } from '@/components/ui/button'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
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
    <main className="min-h-screen bg-brand-rose-300 px-4 py-12">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <DashboardHeader title="Your itinerary" />

        <IntakeAccordion initialAnswers={intakeAnswers} />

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

        <CardWrapper
          title="Photo gallery"
          description="Share and browse photos from the retreat"
        >
          <Button asChild>
            <Link href="/participant/gallery">Open gallery</Link>
          </Button>
        </CardWrapper>

        <CardWrapper
          title="Community"
          description="Chat with other participants and admins on the retreat"
        >
          <Button asChild>
            <Link href="/participant/community">Open Community</Link>
          </Button>
        </CardWrapper>
      </div>
    </main>
  )
}

export default ParticipantPage
