import { asc } from 'drizzle-orm'
import { db } from '@/db'
import { retreats } from '@/db/schema'
import InviteParticipantForm from './InviteParticipantForm'

const InviteParticipantPage = async () => {
  const retreatRows = await db
    .select()
    .from(retreats)
    .orderBy(asc(retreats.startDate))

  return <InviteParticipantForm retreats={retreatRows} />
}

export default InviteParticipantPage
