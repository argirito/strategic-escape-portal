'use client'

import { useState } from 'react'
import { Booking, Participant, ParticipantRow, Retreat, Stage } from '../types'
import { useCheckConflicts } from './hooks/useCheckConflicts'
import { useCreateEvent } from './hooks/useCreateEvent'
import { useCreateRetreatForm } from './hooks/useCreateRetreatForm'
import { useSaveParticipantAssignments } from './hooks/useSaveParticipantAssignments'

const resetParticipantRows = (participants: Participant[]) =>
  participants.map((participant) => ({
    participantId: participant.id,
    excluded: false,
    startTime: '',
    endTime: ''
  }))

const ItineraryWizard = ({
  retreats,
  participants,
  bookingsByParticipant
}: {
  retreats: Retreat[]
  participants: Participant[]
  bookingsByParticipant: Record<string, Booking[]>
}) => {
  const [stage, setStage] = useState<Stage>('retreat')
  const [selectedRetreat, setSelectedRetreat] = useState<Retreat | null>(null)
  const [eventId, setEventId] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [imageUrl, setImageUrl] = useState('')

  const [isGroupEvent, setIsGroupEvent] = useState(false)
  const [date, setDate] = useState('')
  const [groupStart, setGroupStart] = useState('')
  const [groupEnd, setGroupEnd] = useState('')

  const [rows, setRows] = useState<ParticipantRow[]>(() =>
    resetParticipantRows(participants)
  )

  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const [retreatFormState, retreatFormAction, isCreatingRetreat] =
    useCreateRetreatForm((retreat) => {
      setSelectedRetreat(retreat)
      setStage('event')
    })

  const [eventFormState, eventFormAction, isCreatingEvent] = useCreateEvent({
    selectedRetreat,
    onMessage: setSuccessMessage,
    onSuccess: (id) => {
      setEventId(id)
      setStage('participants')
    }
  })

  const includedRows = rows.filter((row) => !row.excluded)
  const { handleSave, isSaving, saveError } = useSaveParticipantAssignments({
    eventId,
    date,
    isGroupEvent,
    groupStart,
    groupEnd,
    participants,
    includedRows,
    onMessage: setSuccessMessage,
    onSuccess: () => {
      setSuccessMessage('Saved successfully.')
      setStage('event')
      setEventId(null)
      setTitle('')
      setDescription('')
      setImageUrl('')
      setIsGroupEvent(false)
      setDate('')
      setGroupStart('')
      setGroupEnd('')
      setRows(resetParticipantRows(participants))
    }
  })

  const { conflicts } = useCheckConflicts({
    isGroupEvent,
    date,
    includedRows,
    participants,
    bookingsByParticipant
  })

  const updateRow = (participantId: string, patch: Partial<ParticipantRow>) => {
    setRows((prev) =>
      prev.map((row) =>
        row.participantId === participantId ? { ...row, ...patch } : row
      )
    )
  }

  const groupZeroDuration =
    isGroupEvent && groupStart !== '' && groupStart === groupEnd

  const groupIncomplete = isGroupEvent && (!groupStart || !groupEnd)

  const individualIncomplete =
    !isGroupEvent &&
    (includedRows.length === 0 ||
      includedRows.some((row) => !row.startTime || !row.endTime))

  const hasConflicts = Object.keys(conflicts).length > 0

  const saveDisabled =
    !date ||
    (isGroupEvent
      ? groupIncomplete || groupZeroDuration
      : individualIncomplete || hasConflicts) ||
    isSaving

  return (
    <main>
      <h1>Create Itinerary</h1>

      {stage === 'retreat' && (
        <section>
          <h2>Choose a retreat</h2>
          {retreats.length > 0 ? (
            <ul>
              {retreats.map((retreat) => (
                <li key={retreat.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRetreat(retreat)
                      setStage('event')
                    }}
                  >
                    {retreat.name} ({retreat.startDate} to {retreat.endDate})
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>No retreats yet.</p>
          )}

          <h2>Or create a new retreat</h2>
          <form action={retreatFormAction}>
            <label htmlFor="retreat-name">Name</label>
            <input id="retreat-name" name="name" type="text" required />

            <label htmlFor="retreat-start">Start date</label>
            <input id="retreat-start" name="startDate" type="date" required />

            <label htmlFor="retreat-end">End date</label>
            <input id="retreat-end" name="endDate" type="date" required />

            <button type="submit" disabled={isCreatingRetreat}>
              {isCreatingRetreat ? 'Creating...' : 'Create retreat'}
            </button>
            {retreatFormState?.message && (
              <p role="alert">{retreatFormState.message}</p>
            )}
          </form>
        </section>
      )}

      {stage === 'event' && selectedRetreat && (
        <section>
          <p>Retreat: {selectedRetreat.name}</p>
          {successMessage && <p role="status">{successMessage}</p>}
          <form action={eventFormAction}>
            <label htmlFor="title">Title</label>
            <input
              id="title"
              name="title"
              type="text"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />

            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              required
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />

            <label htmlFor="imageUrl">Image URL (optional)</label>
            <input
              id="imageUrl"
              name="imageUrl"
              type="text"
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
            />

            <button
              type="submit"
              disabled={!title.trim() || !description.trim() || isCreatingEvent}
            >
              {isCreatingEvent ? 'Saving...' : 'Next'}
            </button>
            {eventFormState?.message && (
              <p role="alert">{eventFormState.message}</p>
            )}
          </form>
        </section>
      )}

      {stage === 'participants' && selectedRetreat && (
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
              {groupZeroDuration && (
                <p role="alert">Start and end time can&apos;t be the same.</p>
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
                          <span role="alert">
                            {conflicts[row.participantId]}
                          </span>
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
      )}
    </main>
  )
}

export default ItineraryWizard
