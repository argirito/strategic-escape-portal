import { SetStateAction } from 'react'
import { useSaveParticipantAssignments } from './hooks/useSaveParticipantAssignments'
import { Booking, Participant, ParticipantRow, Retreat } from '../types'
import { useCheckConflicts } from './hooks/useCheckConflicts'

type ItineraryWizardParticipantSectionProps = {
  isGroupEvent: boolean
  setIsGroupEvent: (isGroupEvent: boolean) => void
  selectedRetreat: Retreat
  date: string
  setDate: (g: string) => void
  groupStart: string
  setGroupStart: (g: string) => void
  setGroupEnd: (g: string) => void
  groupEnd: string
  rows: ParticipantRow[]
  setRows: (value: SetStateAction<ParticipantRow[]>) => void
  participants: Participant[]
  onSuccess: () => void
  onMessage: (m: string | null) => void
  includedRows: ParticipantRow[]
  eventId: string | null
  bookingsByParticipant: Record<string, Booking[]>
}

export const ItineraryWizardParticipantSection = ({
  isGroupEvent,
  setIsGroupEvent,
  selectedRetreat,
  date,
  setDate,
  groupStart,
  setGroupStart,
  groupEnd,
  setGroupEnd,
  rows,
  setRows,
  participants,
  onSuccess,
  onMessage,
  includedRows,
  eventId,
  bookingsByParticipant
}: ItineraryWizardParticipantSectionProps) => {
  const { handleSave, isSaving, saveError } = useSaveParticipantAssignments({
    eventId,
    date,
    isGroupEvent,
    groupStart,
    groupEnd,
    participants,
    includedRows,
    onMessage,
    onSuccess
  })

  const { conflicts } = useCheckConflicts({
    isGroupEvent,
    date,
    includedRows,
    participants,
    bookingsByParticipant,
    groupStart,
    groupEnd
  })

  const groupInvalidDuration =
    isGroupEvent && groupStart !== '' && groupEnd !== '' && groupStart >= groupEnd

  const groupIncomplete = isGroupEvent && (!groupStart || !groupEnd)

  const hasConflicts = Object.keys(conflicts).length > 0

  const individualIncomplete =
    !isGroupEvent &&
    (includedRows.length === 0 ||
      includedRows.some((row) => !row.startTime || !row.endTime))

  const saveDisabled =
    !date ||
    (isGroupEvent
      ? groupIncomplete || groupInvalidDuration
      : individualIncomplete) ||
    hasConflicts ||
    isSaving

  const updateRow = (participantId: string, patch: Partial<ParticipantRow>) => {
    setRows((prev: ParticipantRow[]) =>
      prev.map((row) =>
        row.participantId === participantId ? { ...row, ...patch } : row
      )
    )
  }

  return (
    <section>
      <label htmlFor="is-group-event">
        <input
          id="is-group-event"
          type="checkbox"
          checked={isGroupEvent}
          onChange={(event) => setIsGroupEvent(event.target.checked)}
        />
        Is a group event
      </label>

      <label htmlFor="date">Date</label>
      <input
        id="date"
        type="date"
        value={date}
        min={selectedRetreat.startDate}
        max={selectedRetreat.endDate}
        onChange={(event) => setDate(event.target.value)}
      />

      {isGroupEvent ? (
        <fieldset>
          <legend>Time for all active participants</legend>
          <label htmlFor="group-start">Start time</label>
          <input
            id="group-start"
            type="time"
            value={groupStart}
            onChange={(event) => setGroupStart(event.target.value)}
          />
          <label htmlFor="group-end">End time</label>
          <input
            id="group-end"
            type="time"
            value={groupEnd}
            onChange={(event) => setGroupEnd(event.target.value)}
          />
          {groupInvalidDuration && (
            <p role="alert">Start time must be before end time.</p>
          )}
          {!groupInvalidDuration && hasConflicts && (
            <ul>
              {Object.entries(conflicts).map(([participantId, message]) => {
                const participant = participants.find(
                  (candidate) => candidate.id === participantId
                )
                return (
                  <li key={participantId} role="alert">
                    {participant?.name ?? participant?.email}: {message}
                  </li>
                )
              })}
            </ul>
          )}
        </fieldset>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Participant</th>
              <th>Not for this event</th>
              <th>Start time</th>
              <th>End time</th>
              <th>Conflict</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const participant = participants.find(
                (candidate) => candidate.id === row.participantId
              )
              return (
                <tr key={row.participantId}>
                  <td>{participant?.name ?? participant?.email}</td>
                  <td>
                    <input
                      type="checkbox"
                      checked={row.excluded}
                      onChange={(event) =>
                        updateRow(row.participantId, {
                          excluded: event.target.checked
                        })
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="time"
                      value={row.startTime}
                      disabled={row.excluded}
                      onChange={(event) =>
                        updateRow(row.participantId, {
                          startTime: event.target.value
                        })
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="time"
                      value={row.endTime}
                      disabled={row.excluded}
                      onChange={(event) =>
                        updateRow(row.participantId, {
                          endTime: event.target.value
                        })
                      }
                    />
                  </td>
                  <td>
                    {!row.excluded && conflicts[row.participantId] && (
                      <span role="alert">{conflicts[row.participantId]}</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}

      <button type="button" disabled={saveDisabled} onClick={handleSave}>
        {isSaving ? 'Saving...' : 'Save'}
      </button>
      {saveError && <p role="alert">{saveError}</p>}
    </section>
  )
}
