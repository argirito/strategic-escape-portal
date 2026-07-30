import { useMemo } from 'react'
import { Booking, Participant, ParticipantRow } from '../../types'

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

const rangesOverlap = (
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
) => aStart < bEnd && aEnd > bStart

type UseCheckConflicts = {
  isGroupEvent: boolean
  date: string
  includedRows: ParticipantRow[]
  participants: Participant[]
  bookingsByParticipant: Record<string, Booking[]>
  groupStart: string
  groupEnd: string
  currentEventId: string | null
}

export const useCheckConflicts = ({
  isGroupEvent,
  date,
  includedRows,
  participants,
  bookingsByParticipant,
  groupStart,
  groupEnd,
  currentEventId
}: UseCheckConflicts) => {
  const conflicts = useMemo(() => {
    const result: Record<string, string> = {}
    if (!date) return result

    // Existing-bookings check (check A), shared by both modes: does this
    // participant already have a booking that day overlapping the given
    // range? Group mode uses this alone, individual mode uses it alongside
    // check B below. A booking belonging to the event currently being
    // edited is excluded, its own prior assignment isn't a conflict against
    // the replacement being prepared for it (mirrors the same exclusion in
    // saveParticipantAssignments's server-side check).
    const findExistingConflict = (
      participantId: string,
      start: number,
      end: number
    ) => {
      const existingForDay = (bookingsByParticipant[participantId] ?? [])
        .filter((booking) => booking.eventId !== currentEventId)
        .filter((booking) => booking.start.slice(0, 10) === date)

      return existingForDay.find((booking) =>
        rangesOverlap(
          start,
          end,
          toMinutes(booking.start.slice(11, 16)),
          toMinutes(booking.end.slice(11, 16))
        )
      )
    }

    if (isGroupEvent) {
      // A group event assigns the exact same slot to every participant by
      // design, so they can't overlap with each other (no check B here).
      // They can still individually already have a conflicting booking
      // from some other event, which is what this checks.
      if (
        !groupStart ||
        !groupEnd ||
        toMinutes(groupStart) >= toMinutes(groupEnd)
      ) {
        return result
      }

      const start = toMinutes(groupStart)
      const end = toMinutes(groupEnd)

      for (const row of includedRows) {
        const clashing = findExistingConflict(row.participantId, start, end)
        if (clashing) {
          result[row.participantId] =
            `Already booked ${clashing.start.slice(11, 16)}-${clashing.end.slice(11, 16)} that day.`
        }
      }

      return result
    }

    for (const row of includedRows) {
      if (!row.startTime || !row.endTime) continue
      if (toMinutes(row.startTime) >= toMinutes(row.endTime)) {
        result[row.participantId] = 'Start time must be before end time.'
        continue
      }

      const start = toMinutes(row.startTime)
      const end = toMinutes(row.endTime)

      const other = includedRows.find((candidate) => {
        if (candidate.participantId === row.participantId) return false
        if (!candidate.startTime || !candidate.endTime) return false
        return rangesOverlap(
          start,
          end,
          toMinutes(candidate.startTime),
          toMinutes(candidate.endTime)
        )
      })
      if (other) {
        const otherParticipant = participants.find(
          (participant) => participant.id === other.participantId
        )
        result[row.participantId] =
          `Overlaps with ${otherParticipant?.name ?? otherParticipant?.email ?? 'another participant'} in this event.`
        continue
      }

      const clashing = findExistingConflict(row.participantId, start, end)
      if (clashing) {
        result[row.participantId] =
          `Already booked ${clashing.start.slice(11, 16)}-${clashing.end.slice(11, 16)} that day.`
      }
    }

    return result
  }, [
    includedRows,
    date,
    isGroupEvent,
    bookingsByParticipant,
    participants,
    groupStart,
    groupEnd,
    currentEventId
  ])

  return { conflicts }
}
