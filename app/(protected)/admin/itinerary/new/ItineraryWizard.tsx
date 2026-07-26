'use client'

import { useState } from 'react'
import { Booking, Participant, ParticipantRow, Retreat, Stage } from '../types'
import { ItineraryWizardEventSection } from './ItineraryWizardEventSection'
import { ItineraryWizardParticipantSection } from './ItineraryWizardParticipantSection'
import { ItineraryWizardRetreatSection } from './ItineraryWizardRetreatSection'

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

  const includedRows = rows.filter((row) => !row.excluded)

  return (
    <main>
      <h1>Create Itinerary</h1>
      {stage === 'retreat' && (
        <ItineraryWizardRetreatSection
          retreats={retreats}
          onSelectedRetreat={setSelectedRetreat}
          onAdvanceToEvent={() => setStage('event')}
        />
      )}

      {stage === 'event' && selectedRetreat && (
        <ItineraryWizardEventSection
          title={title}
          setTitle={setTitle}
          description={description}
          setDescription={setDescription}
          imageUrl={imageUrl}
          setImageUrl={setImageUrl}
          selectedRetreat={selectedRetreat}
          successMessage={successMessage}
          setSuccessMessage={setSuccessMessage}
          onEventCreated={(id) => {
            setEventId(id)
            setStage('participants')
          }}
        />
      )}

      {stage === 'participants' && selectedRetreat && (
        <ItineraryWizardParticipantSection
          isGroupEvent={isGroupEvent}
          setIsGroupEvent={setIsGroupEvent}
          selectedRetreat={selectedRetreat}
          date={date}
          setDate={setDate}
          groupStart={groupStart}
          setGroupStart={setGroupStart}
          groupEnd={groupEnd}
          setGroupEnd={setGroupEnd}
          rows={rows}
          setRows={setRows}
          participants={participants}
          bookingsByParticipant={bookingsByParticipant}
          onMessage={setSuccessMessage}
          onSuccess={() => {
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
          }}
          includedRows={includedRows}
          eventId={eventId}
        />
      )}
    </main>
  )
}

export default ItineraryWizard
