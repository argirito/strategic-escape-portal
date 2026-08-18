'use server'

import { and, eq, inArray, ne, or, sql } from 'drizzle-orm'
import { del } from '@vercel/blob'
import { db } from '@/db'
import { events, participantsEvents, retreats } from '@/db/schema'
import { auth } from '@/auth'
import {
  EventAssignment,
  EventReuseFilter,
  ItineraryEvent,
  ReusableEvent
} from '../types'
import { getParticipantsForRetreat } from './participantAvailability'
import {
  countMarkdownImages,
  extractBlobUrls,
  isBlobUrl
} from '@/lib/blob/extractBlobUrls'

const MAX_CONTENT_IMAGES = 3

// Best effort, deliberately swallowed: the event save/delete itself already
// succeeded by the time this runs, an orphaned blob left behind by a failed
// del() call is a minor storage-cost issue, not something worth surfacing
// as an error to the admin over.
const deleteBlobsQuietly = async (urls: string[]): Promise<void> => {
  if (urls.length === 0) return
  try {
    await del(urls)
  } catch (error) {
    console.error('Failed to delete orphaned blob(s):', error)
  }
}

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
  eventId?: string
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
  const imageUrl = input.imageUrl.trim() || null

  if (!title || !description) {
    return {
      status: 'error',
      message: 'Title and description are required.'
    }
  }

  // Defense in depth for requirement 7's limit of 3 images: the editor
  // toolbar already blocks inserting a 4th (EventContentEditor.tsx), this
  // is the re-check on the authoritative write, same "client blocks live,
  // server re-validates at save" pattern saveParticipantAssignments already
  // uses for its own conflict checks below.
  if (countMarkdownImages(description) > MAX_CONTENT_IMAGES) {
    return {
      status: 'error',
      message: `An event can have at most ${MAX_CONTENT_IMAGES} images in its content.`
    }
  }

  if (input.eventId) {
    const [previous] = await db
      .select({ description: events.description, imageUrl: events.imageUrl })
      .from(events)
      .where(eq(events.id, input.eventId))
      .limit(1)

    const [event] = await db
      .update(events)
      .set({ title, description, imageUrl })
      .where(eq(events.id, input.eventId))
      .returning({ id: events.id })

    if (!event) {
      return { status: 'error', message: 'Event not found.' }
    }

    // Requirements 13 and 15: anything that was a Blob URL before and isn't
    // referenced anymore after this save gets cleaned up. Only meaningful
    // once the write above has actually succeeded, del() calls against
    // Vercel Blob are never part of the database write itself.
    if (previous) {
      const previousContentUrls = new Set(extractBlobUrls(previous.description))
      const currentContentUrls = new Set(extractBlobUrls(description))
      const orphanedContentUrls = [...previousContentUrls].filter(
        (url) => !currentContentUrls.has(url)
      )

      const orphanedCoverUrl =
        previous.imageUrl &&
        previous.imageUrl !== imageUrl &&
        isBlobUrl(previous.imageUrl)
          ? [previous.imageUrl]
          : []

      await deleteBlobsQuietly([...orphanedContentUrls, ...orphanedCoverUrl])
    }

    return { status: 'success', eventId: event.id }
  }

  const [event] = await db
    .insert(events)
    .values({
      retreatId: input.retreatId,
      title,
      description,
      imageUrl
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
  retreatId: string
  date: string
  isGroupEvent: boolean
  assignments: Assignment[]
}): Promise<SaveAssignmentsState> => {
  const session = await auth()
  if (!session?.user || session.user.role !== 'admin') {
    return { status: 'error', message: 'Not authorized.' }
  }

  const { eventId, retreatId, date, isGroupEvent, assignments } = input

  if (assignments.length === 0) {
    return { status: 'error', message: 'No participants to assign.' }
  }

  const [event] = await db
    .select({ id: events.id })
    .from(events)
    .where(eq(events.id, eventId))

  if (!event) {
    return { status: 'error', message: 'Event not found.' }
  }

  // Validated against the retreat the admin is currently working in
  // (retreatId, passed in from the wizard's own selectedRetreat), not
  // events.retreatId (the event's own creating retreat): a linked event
  // keeps its original retreatId even when scheduled into a different
  // retreat (see getEventsForRetreat's comment on the same distinction), so
  // joining through that FK here would validate the date against the wrong
  // retreat's range whenever a linked event's origin differs from the
  // retreat it's actually being scheduled into.
  const [retreat] = await db
    .select({ startDate: retreats.startDate, endDate: retreats.endDate })
    .from(retreats)
    .where(eq(retreats.id, retreatId))

  if (!retreat) {
    return { status: 'error', message: 'Retreat not found.' }
  }

  if (date < retreat.startDate || date > retreat.endDate) {
    return {
      status: 'error',
      message: "The selected date is outside the retreat's date range."
    }
  }

  // Requirement 8: start must be strictly before end for any included
  // participant, in both group and individual mode. String comparison is
  // safe here, "HH:mm" sorts lexicographically the same as chronologically.
  for (const assignment of assignments) {
    if (assignment.startTime >= assignment.endTime) {
      return {
        status: 'error',
        message: 'Start time must be before end time.'
      }
    }
  }

  const withDatetimes = assignments.map((assignment) => ({
    participantId: assignment.participantId,
    start: toDatetime(date, assignment.startTime),
    end: toDatetime(date, assignment.endTime)
  }))

  // Check B: within this same not-yet-saved event, no two participants can
  // have overlapping slots (a non-group event has a capacity of one). Only
  // applies to individual events, a group event assigns the exact same
  // slot to everyone by design, so participants within it can't conflict
  // with each other.
  if (!isGroupEvent) {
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
  }

  // Check A: against each participant's own existing bookings on this date,
  // across any event OTHER than this one. Applies to both modes, a group
  // event can still double-book someone who already has an individual slot
  // at that time. The current eventId is excluded: re-saving assignments
  // for an event being edited (its own prior rows still exist at this
  // point, they're only replaced below) must not self-conflict against
  // what it's about to replace. Re-queried here rather than trusting the
  // client's live check, this is the authoritative, final validation.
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
          ne(participantsEvents.eventId, eventId),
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

  // Every check above passed. is_group_event, dropping this event's prior
  // assignment rows, and inserting the new set all happen atomically:
  // drizzle-orm/neon-http has no db.transaction() support (verified against
  // the installed driver source, it throws "No transactions support in
  // neon-http driver"), but db.batch(...) uses Neon's own atomic
  // multi-statement transaction API in a single HTTP call. Without this, a
  // failing insert after a successful delete could leave the event with
  // zero assignments, and re-saving an edited event's assignments would
  // otherwise accumulate duplicate rows instead of replacing them.
  await db.batch([
    db.update(events).set({ isGroupEvent }).where(eq(events.id, eventId)),
    db
      .delete(participantsEvents)
      .where(eq(participantsEvents.eventId, eventId)),
    db.insert(participantsEvents).values(
      withDatetimes.map((assignment) => ({
        participantId: assignment.participantId,
        eventId,
        startDatetime: assignment.start,
        endDatetime: assignment.end
      }))
    )
  ])

  return { status: 'success' }
}

type DeleteEventState =
  | { status: 'success' }
  | { status: 'error'; message: string }

export const deleteEvent = async (
  eventId: string
): Promise<DeleteEventState> => {
  const session = await auth()
  if (!session?.user || session.user.role !== 'admin') {
    return { status: 'error', message: 'Not authorized.' }
  }

  // Read before delete, there's no other way to know which blobs this
  // event referenced once its row is gone (requirement 16).
  const [target] = await db
    .select({ description: events.description, imageUrl: events.imageUrl })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1)

  // participants_events.event_id has onDelete: 'cascade' (verified in
  // schema.ts), so this alone removes any assignment rows for the event too.
  await db.delete(events).where(eq(events.id, eventId))

  // Blobs are deleted after the row, not before: if the delete above were
  // to fail, better an orphaned blob than an event whose description still
  // references an image that's already gone.
  if (target) {
    const contentUrls = extractBlobUrls(target.description)
    const coverUrl =
      target.imageUrl && isBlobUrl(target.imageUrl) ? [target.imageUrl] : []
    await deleteBlobsQuietly([...contentUrls, ...coverUrl])
  }

  return { status: 'success' }
}

type GetEventsForRetreatState =
  | { status: 'success'; events: ItineraryEvent[] }
  | { status: 'error'; message: string }

export const getEventsForRetreat = async (
  retreatId: string
): Promise<GetEventsForRetreatState> => {
  const session = await auth()
  if (!session?.user || session.user.role !== 'admin') {
    return { status: 'error', message: 'Not authorized.' }
  }

  const participantIds = (await getParticipantsForRetreat(retreatId)).map(
    (participant) => participant.id
  )

  // events.retreatId alone used to be "the" answer to "does this event
  // belong to this retreat", but it's a single FK, it can't represent an
  // event appearing in more than one retreat. Event reuse's "link" flow
  // creates participants_events rows for this retreat's own participants
  // against an eventId whose own retreatId still points at whichever
  // retreat originally created it, so that alone would make a linked event
  // invisible here. An event is in scope for this retreat if it either owns
  // this retreatId, or has at least one booking for a participant currently
  // assigned to this retreat.
  const linkedEventRows = participantIds.length
    ? await db
        .selectDistinct({ eventId: participantsEvents.eventId })
        .from(participantsEvents)
        .where(inArray(participantsEvents.participantId, participantIds))
    : []
  const linkedEventIds = linkedEventRows.map((row) => row.eventId)

  const scopeConditions = [eq(events.retreatId, retreatId)]
  if (linkedEventIds.length > 0) {
    scopeConditions.push(inArray(events.id, linkedEventIds))
  }

  const rows = await db
    .select({
      eventId: events.id,
      title: events.title,
      description: events.description,
      imageUrl: events.imageUrl,
      isGroupEvent: events.isGroupEvent,
      start: participantsEvents.startDatetime,
      end: participantsEvents.endDatetime
    })
    .from(events)
    // Joined bookings are restricted to this retreat's own participants too,
    // not just any booking of the event globally: a linked event's day/time
    // shown here must reflect this retreat's own occurrence, not bleed in
    // an unrelated occurrence scheduled for a different retreat.
    .leftJoin(
      participantsEvents,
      and(
        eq(participantsEvents.eventId, events.id),
        participantIds.length
          ? inArray(participantsEvents.participantId, participantIds)
          : sql`false`
      )
    )
    .where(or(...scopeConditions))

  // Grouped in JS by eventId, same style already used for
  // bookingsByParticipant in queries.ts, rather than a SQL aggregate. An
  // event's day/time range only exists once it has >= 1 participants_events
  // row (events has no date column of its own), the LEFT JOIN's null row
  // for an event with none is what leaves day/startTime/endTime as null.
  const eventsById = new Map<string, ItineraryEvent>()

  for (const row of rows) {
    const current = eventsById.get(row.eventId) ?? {
      id: row.eventId,
      title: row.title,
      description: row.description,
      imageUrl: row.imageUrl,
      isGroupEvent: row.isGroupEvent,
      assignmentCount: 0,
      day: null,
      startTime: null,
      endTime: null
    }

    if (row.start && row.end) {
      current.assignmentCount += 1
      current.day = row.start.slice(0, 10)
      const startTime = row.start.slice(11, 16)
      const endTime = row.end.slice(11, 16)
      // Individual events can have different participants at different
      // times within the same event, the card shows the overall span the
      // event covers (earliest start to latest end), not one participant's
      // slot.
      current.startTime =
        !current.startTime || startTime < current.startTime
          ? startTime
          : current.startTime
      current.endTime =
        !current.endTime || endTime > current.endTime
          ? endTime
          : current.endTime
    }

    eventsById.set(row.eventId, current)
  }

  return { status: 'success', events: Array.from(eventsById.values()) }
}

type GetEventAssignmentsState =
  | { status: 'success'; assignments: EventAssignment[] }
  | { status: 'error'; message: string }

export const getEventAssignments = async (
  eventId: string
): Promise<GetEventAssignmentsState> => {
  const session = await auth()
  if (!session?.user || session.user.role !== 'admin') {
    return { status: 'error', message: 'Not authorized.' }
  }

  const rows = await db
    .select({
      participantId: participantsEvents.participantId,
      start: participantsEvents.startDatetime,
      end: participantsEvents.endDatetime
    })
    .from(participantsEvents)
    .where(eq(participantsEvents.eventId, eventId))

  const assignments: EventAssignment[] = rows.map((row) => ({
    participantId: row.participantId,
    startTime: row.start.slice(11, 16),
    endTime: row.end.slice(11, 16)
  }))

  return { status: 'success', assignments }
}

type GetReusableEventsState =
  | { status: 'success'; events: ReusableEvent[] }
  | { status: 'error'; message: string }

// The retreat joined here is always the event's own creating retreat
// (events.retreatId), unrelated to the retreatId-membership question
// getEventsForRetreat deals with above, this is purely "where did this
// reusable event originally come from", for the reuse panel's display.
export const getReusableEvents = async (
  filter: EventReuseFilter,
  currentRetreatId: string
): Promise<GetReusableEventsState> => {
  const session = await auth()
  if (!session?.user || session.user.role !== 'admin') {
    return { status: 'error', message: 'Not authorized.' }
  }

  const query = db
    .select({
      id: events.id,
      title: events.title,
      description: events.description,
      imageUrl: events.imageUrl,
      isGroupEvent: events.isGroupEvent,
      retreatId: retreats.id,
      retreatName: retreats.name,
      retreatStartDate: retreats.startDate,
      retreatEndDate: retreats.endDate
    })
    .from(events)
    .innerJoin(retreats, eq(events.retreatId, retreats.id))

  const rows =
    filter === 'this-retreat'
      ? await query.where(eq(events.retreatId, currentRetreatId))
      : await query

  const reusableEvents: ReusableEvent[] = rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    imageUrl: row.imageUrl,
    isGroupEvent: row.isGroupEvent,
    retreat: {
      id: row.retreatId,
      name: row.retreatName,
      startDate: row.retreatStartDate,
      endDate: row.retreatEndDate
    }
  }))

  return { status: 'success', events: reusableEvents }
}
