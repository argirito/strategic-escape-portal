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
}

export const useCheckConflicts = ({
  isGroupEvent,
  date,
  includedRows,
  participants,
  bookingsByParticipant
}: UseCheckConflicts) => {
  const conflicts = useMemo(() => {
    if (isGroupEvent || !date) return {}

    const result: Record<string, string> = {}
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

      const existingForDay = (
        bookingsByParticipant[row.participantId] ?? []
      ).filter((booking) => booking.start.slice(0, 10) === date)
      const clashing = existingForDay.find((booking) =>
        rangesOverlap(
          start,
          end,
          toMinutes(booking.start.slice(11, 16)),
          toMinutes(booking.end.slice(11, 16))
        )
      )
      if (clashing) {
        result[row.participantId] =
          `Already booked ${clashing.start.slice(11, 16)}-${clashing.end.slice(11, 16)} that day.`
      }
    }

    return result
  }, [includedRows, date, isGroupEvent, bookingsByParticipant, participants])

  return { conflicts }
}
