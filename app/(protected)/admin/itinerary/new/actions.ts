'use server'

import { and, eq, sql } from 'drizzle-orm'
import { db } from '@/db'
import { events, participantsEvents, retreats } from '@/db/schema'
import { auth } from '@/auth'

type Retreat = {
  id: string
  name: string
  startDate: string
  endDate: string
}

type CreateRetreatState =
  | { status: 'success'; retreat: Retreat }
  | { status: 'error'; message: string }

export const createRetreat = async (input: {
  name: string
  startDate: string
  endDate: string
}): Promise<CreateRetreatState> => {
  const session = await auth()
  if (!session?.user || session.user.role !== 'admin') {
    return { status: 'error', message: 'Not authorized.' }
  }

  const name = input.name.trim()
  if (!name) {
    return { status: 'error', message: 'Name is required.' }
  }
  if (!input.startDate || !input.endDate || input.startDate > input.endDate) {
    return {
      status: 'error',
      message: 'Start date must be on or before the end date.'
    }
  }

  const [retreat] = await db
    .insert(retreats)
    .values({ name, startDate: input.startDate, endDate: input.endDate })
    .returning()

  return { status: 'success', retreat }
}

type CreateEventState =
  | { status: 'success'; eventId: string }
  | { status: 'error'; message: string }

export const createEvent = async (input: {
  retreatId: string
  title: string
  description: string
  imageUrl: string
}): Promise<CreateEventState> => {
  const session = await auth()
  if (!session?.user || session.user.role !== 'admin') {
    return { status: 'error', message: 'Not authorized.' }
  }

  const title = input.title.trim()
  const description = input.description.trim()

  if (!title || !description) {
    return {
      status: 'error',
      message: 'Title and description are required.'
    }
  }

  const [event] = await db
    .insert(events)
    .values({
      retreatId: input.retreatId,
      title,
      description,
      imageUrl: input.imageUrl.trim() || null
    })
    .returning({ id: events.id })

  return { status: 'success', eventId: event.id }
}

type Assignment = {
  participantId: string
  startTime: string
  endTime: string
}

type SaveAssignmentsState =
  | { status: 'success' }
  | { status: 'error'; message: string }

const toDatetime = (date: string, time: string) => `${date} ${time}:00`

export const saveParticipantAssignments = async (input: {
  eventId: string
  date: string
  isGroupEvent: boolean
  assignments: Assignment[]
}): Promise<SaveAssignmentsState> => {
  const session = await auth()
  if (!session?.user || session.user.role !== 'admin') {
    return { status: 'error', message: 'Not authorized.' }
  }

  const { eventId, date, isGroupEvent, assignments } = input

  if (assignments.length === 0) {
    return { status: 'error', message: 'No participants to assign.' }
  }

  const [eventWithRetreat] = await db
    .select({
      retreatStartDate: retreats.startDate,
      retreatEndDate: retreats.endDate
    })
    .from(events)
    .innerJoin(retreats, eq(events.retreatId, retreats.id))
    .where(eq(events.id, eventId))

  if (!eventWithRetreat) {
    return { status: 'error', message: 'Event not found.' }
  }

  console.log('*****', date, eventWithRetreat)

  if (
    // new Date(date) < new Date(eventWithRetreat.retreatStartDate) ||
    // new Date(date)  > new Date(eventWithRetreat.retreatEndDate)
    date < eventWithRetreat.retreatStartDate ||
    date > eventWithRetreat.retreatEndDate
  ) {
    return {
      status: 'error',
      message: `The selected date ${date} is outside the retreat's date range: ${eventWithRetreat.retreatStartDate} - ${eventWithRetreat.retreatEndDate}`
      // message: "The selected date is outside the retreat's date range."
    }
  }

  // Requirement 8: zero duration is invalid for any included participant,
  // in both group and individual mode.
  for (const assignment of assignments) {
    if (assignment.startTime === assignment.endTime) {
      return {
        status: 'error',
        message: "Start and end time can't be the same."
      }
    }
  }

  const withDatetimes = assignments.map((assignment) => ({
    participantId: assignment.participantId,
    start: toDatetime(date, assignment.startTime),
    end: toDatetime(date, assignment.endTime)
  }))

  // Requirement 7: overlap checks only apply to individual (non-group)
  // events, by design, group events skip both checks below.
  if (!isGroupEvent) {
    // Check B: within this same not-yet-saved event, no two participants
    // can have overlapping slots (a non-group event has a capacity of one).
    for (let i = 0; i < withDatetimes.length; i++) {
      for (let j = i + 1; j < withDatetimes.length; j++) {
        const a = withDatetimes[i]
        const b = withDatetimes[j]
        if (a.start < b.end && a.end > b.start) {
          return {
            status: 'error',
            message: 'Two participants have overlapping times in this event.'
          }
        }
      }
    }

    // Check A: against each participant's own existing bookings on this date,
    // across any event. Re-queried here rather than trusting the client's
    // live check, this is the authoritative, final validation.
    for (const assignment of withDatetimes) {
      const existing = await db
        .select({
          start: participantsEvents.startDatetime,
          end: participantsEvents.endDatetime
        })
        .from(participantsEvents)
        .where(
          and(
            eq(participantsEvents.participantId, assignment.participantId),
            sql`${participantsEvents.startDatetime}::date = ${date}::date`
          )
        )

      const conflict = existing.some(
        (row) => row.start < assignment.end && row.end > assignment.start
      )
      if (conflict) {
        return {
          status: 'error',
          message:
            'One or more participants already have a booking that overlaps this time.'
        }
      }
    }
  }

  // is_group_event is only known once the admin reaches this step (the
  // checkbox lives here, not in event creation), so it's written now,
  // alongside the participant rows, only once every check above has passed.
  await db.update(events).set({ isGroupEvent }).where(eq(events.id, eventId))

  await db.insert(participantsEvents).values(
    withDatetimes.map((assignment) => ({
      participantId: assignment.participantId,
      eventId,
      startDatetime: assignment.start,
      endDatetime: assignment.end
    }))
  )

  return { status: 'success' }
}
