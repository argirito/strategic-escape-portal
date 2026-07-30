'use server'

import { and, eq } from 'drizzle-orm'
import { db } from '@/db'
import { events, participantProfiles, participantsEvents, retreats } from '@/db/schema'
import { auth } from '@/auth'
import { Retreat } from '../admin/itinerary/types'

export type ParticipantItineraryEvent = {
  id: string
  title: string
  description: string
  isGroupEvent: boolean
  day: string
  startTime: string
  endTime: string
}

type GetParticipantItineraryState =
  | { status: 'success'; retreat: Retreat; events: ParticipantItineraryEvent[] }
  | { status: 'no-retreat' }
  | { status: 'error'; message: string }

// Deliberately not a variant of getEventsForRetreat (admin/itinerary/new/actions.ts):
// that one is admin-only and computes each event's min/max time span across every
// attendee, this needs the current participant's own specific time for each event,
// and must derive who "the current participant" is from their own session, never
// from a caller-supplied id.
export const getParticipantItinerary =
  async (): Promise<GetParticipantItineraryState> => {
    const session = await auth()
    if (!session?.user || session.user.role !== 'participant') {
      return { status: 'error', message: 'Not authorized.' }
    }

    const userId = session.user.id
    if (!userId) {
      return { status: 'error', message: 'Not authorized.' }
    }

    const [profile] = await db
      .select({ retreatId: participantProfiles.retreatId })
      .from(participantProfiles)
      .where(eq(participantProfiles.userId, userId))
      .limit(1)

    if (!profile?.retreatId) {
      return { status: 'no-retreat' }
    }

    const [retreat] = await db
      .select()
      .from(retreats)
      .where(eq(retreats.id, profile.retreatId))
      .limit(1)

    if (!retreat) {
      return { status: 'no-retreat' }
    }

    const rows = await db
      .select({
        id: events.id,
        title: events.title,
        description: events.description,
        isGroupEvent: events.isGroupEvent,
        start: participantsEvents.startDatetime,
        end: participantsEvents.endDatetime
      })
      .from(events)
      .innerJoin(
        participantsEvents,
        and(
          eq(participantsEvents.eventId, events.id),
          eq(participantsEvents.participantId, userId)
        )
      )
      .where(eq(events.retreatId, retreat.id))

    const itineraryEvents: ParticipantItineraryEvent[] = rows.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      isGroupEvent: row.isGroupEvent,
      day: row.start.slice(0, 10),
      startTime: row.start.slice(11, 16),
      endTime: row.end.slice(11, 16)
    }))

    return { status: 'success', retreat, events: itineraryEvents }
  }
