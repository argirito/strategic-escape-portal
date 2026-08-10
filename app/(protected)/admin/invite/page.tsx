import type { Metadata } from 'next'
import { asc } from 'drizzle-orm'
import { db } from '@/db'
import { retreats } from '@/db/schema'
import InviteParticipantForm from './InviteParticipantForm'

export const metadata: Metadata = {
  title: 'Invite a participant'
}

const InviteParticipantPage = async ({
  searchParams
}: {
  searchParams: Promise<{ retreatId?: string }>
}) => {
  const { retreatId } = await searchParams
  const retreatRows = await db
    .select()
    .from(retreats)
    .orderBy(asc(retreats.startDate))

  // Only preselect a retreatId that actually exists, a stale or hand-typed
  // one falls back to the normal unselected state.
  const initialRetreatId = retreatRows.some((retreat) => retreat.id === retreatId)
    ? retreatId
    : undefined

  return (
    <InviteParticipantForm
      retreats={retreatRows}
      initialRetreatId={initialRetreatId}
    />
  )
}

export default InviteParticipantPage
