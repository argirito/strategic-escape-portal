import { useState, useTransition } from 'react'
import { saveParticipantAssignments } from '../actions'
import { Participant, ParticipantRow } from '../../types'

type UseSaveParticipantAssignments = {
  eventId: string | null
  date: string
  isGroupEvent: boolean
  groupStart: string
  groupEnd: string
  participants: Participant[]
  includedRows: ParticipantRow[]
  onSuccess: () => void
  onMessage: (m: string | null) => void
}

export const useSaveParticipantAssignments = ({
  eventId,
  date,
  isGroupEvent,
  groupStart,
  groupEnd,
  participants,
  includedRows,
  onMessage,
  onSuccess
}: UseSaveParticipantAssignments) => {
  const [isSaving, startSaveTransition] = useTransition()
  const [saveError, setSaveError] = useState<string | null>(null)

  const handleSave = () => {
    if (!eventId) return

    const assignments = isGroupEvent
      ? participants.map((participant) => ({
          participantId: participant.id,
          startTime: groupStart,
          endTime: groupEnd
        }))
      : includedRows.map((row) => ({
          participantId: row.participantId,
          startTime: row.startTime,
          endTime: row.endTime
        }))

    setSaveError(null)
    onMessage(null)
    startSaveTransition(async () => {
      const result = await saveParticipantAssignments({
        eventId,
        date,
        isGroupEvent,
        assignments
      })

      if (result.status === 'error') {
        setSaveError(result.message)
        return
      }
      onSuccess()
    })
  }

  return { handleSave, isSaving, saveError }
}
