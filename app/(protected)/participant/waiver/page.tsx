import { redirect } from 'next/navigation'
import { getWaiverStatus } from './actions'
import { WaiverGateView } from './WaiverGateView'

// Defense-in-depth re-check, mirrors proxy.ts's own reasoning (see that
// file's comment): if the waiver was already accepted (proxy bypassed, or
// this page reached some other way), don't show the gate again, requirement
// 7 ("SHALL NOT show the waiver gate view again").
const WaiverGatePage = async () => {
  const { accepted } = await getWaiverStatus()
  if (accepted) {
    redirect('/participant')
  }

  return (
    <main className="min-h-screen bg-brand-rose-300 px-4 py-12">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <WaiverGateView />
      </div>
    </main>
  )
}

export default WaiverGatePage
