import { and, eq, gte, lte } from 'drizzle-orm'
import { db } from '@/db'
import { participantProfiles, retreats, users } from '@/db/schema'
import { Participant, Retreat } from '../types'

// "Active" means today falls within the retreat's date range, a stand-in for
// "the retreat currently being run", not a general date-overlap system. A
// participant tied to some other, future retreat still counts as available,
// see Feature 3.1's scope notes, this is a deliberate simplification.
export const getActiveRetreat = async (): Promise<Retreat | null> => {
  const today = new Date().toISOString().slice(0, 10)

  const [retreat] = await db
    .select({
      id: retreats.id,
      name: retreats.name,
      startDate: retreats.startDate,
      endDate: retreats.endDate
    })
    .from(retreats)
    .where(and(lte(retreats.startDate, today), gte(retreats.endDate, today)))
    .limit(1)

  return retreat ?? null
}

// Every role: 'participant' user, except those tied (via participant_profiles.
// retreatId) to today's active retreat or to excludeRetreatId (the retreat
// currently being worked on in the wizard, if any), so the caller never
// re-offers someone already on the retreat being built.
export const getAvailableParticipants = async (
  excludeRetreatId?: string
): Promise<Participant[]> => {
  const activeRetreat = await getActiveRetreat()

  const excludedRetreatIds = [activeRetreat?.id, excludeRetreatId].filter(
    (id): id is string => Boolean(id)
  )

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      retreatId: participantProfiles.retreatId
    })
    .from(users)
    .leftJoin(participantProfiles, eq(participantProfiles.userId, users.id))
    .where(eq(users.role, 'participant'))

  return rows
    .filter((row) => !row.retreatId || !excludedRetreatIds.includes(row.retreatId))
    .map(({ id, email, name }) => ({ id, email, name }))
}

// Whether this retreat already has at least one participant attached, a
// separate question from getAvailableParticipants: a retreat can have
// participants assigned (via Piece B's reuse picker) while the general pool
// of free participants is empty, that retreat is still fine to build events
// for, it just has nobody *left over* to add.
export const hasAssignedParticipant = async (
  retreatId: string
): Promise<boolean> => {
  const [row] = await db
    .select({ id: participantProfiles.id })
    .from(participantProfiles)
    .where(eq(participantProfiles.retreatId, retreatId))
    .limit(1)

  return Boolean(row)
}
