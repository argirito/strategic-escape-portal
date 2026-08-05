import { db } from '@/db'
import { participantsEvents, retreats, users } from '@/db/schema'
import { asc, eq, inArray } from 'drizzle-orm'
import { getParticipantsForRetreat } from './participantAvailability'

export type Booking = Record<
  string,
  { eventId: string; start: string; end: string }[]
>

export type ItineraryData = {
  retreats: {
    id: string
    name: string
    startDate: string
    endDate: string
    createdAt: Date
  }[]
  participants: {
    id: string
    email: string
    name: string | null
  }[]
  bookingsByParticipant: Booking
}

export const getItineraryData = async (
  retreatId?: string
): Promise<ItineraryData> => {
  const [retreatRows, participantRows] = await Promise.all([
    db.select().from(retreats).orderBy(asc(retreats.startDate)),
    retreatId
      ? getParticipantsForRetreat(retreatId)
      : db
          .select({ id: users.id, email: users.email, name: users.name })
          .from(users)
          .where(eq(users.role, 'participant'))
  ])

  const participantIds = participantRows.map((participant) => participant.id)

  const bookingRows = participantIds.length
    ? await db
        .select({
          participantId: participantsEvents.participantId,
          eventId: participantsEvents.eventId,
          start: participantsEvents.startDatetime,
          end: participantsEvents.endDatetime
        })
        .from(participantsEvents)
        .where(inArray(participantsEvents.participantId, participantIds))
    : []

  const bookingsByParticipant: Record<
    string,
    { eventId: string; start: string; end: string }[]
  > = {}

  for (const row of bookingRows) {
    const bookings = bookingsByParticipant[row.participantId] ?? []
    bookings.push({ eventId: row.eventId, start: row.start, end: row.end })
    bookingsByParticipant[row.participantId] = bookings
  }

  return {
    retreats: retreatRows,
    participants: participantRows,
    bookingsByParticipant
  }
}
