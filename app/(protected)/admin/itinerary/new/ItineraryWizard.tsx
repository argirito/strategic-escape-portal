'use client'

import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Booking, Participant, ParticipantRow, Retreat, Stage } from '../types'
import { ItineraryWizardEventSection } from './ItineraryWizardEventSection'
import { ItineraryWizardParticipantSection } from './ItineraryWizardParticipantSection'
import { ItineraryWizardRetreatSection } from './ItineraryWizardRetreatSection'
import { cn } from '@/lib/utils'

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

  const handleBack = () => {
    if (stage === 'event') {
      setStage('retreat')
      return
    }
    if (stage === 'participants') {
      setStage('event')
      return
    }
  }

  return (
    <main className="min-h-screen bg-brand-rose-300 px-4 py-12">
      <div
        // className="mx-auto flex max-w-xl flex-col gap-8"
        className={cn(
          'mx-auto flex flex-col gap-8',
          stage === 'participants' ? 'max-w-3xl' : 'max-w-xl'
        )}
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-heading text-3xl text-foreground">
              Create Itinerary
            </h1>
          </div>
          {stage === 'retreat' ? (
            <Button asChild variant="outline">
              <Link href="/admin">
                <ArrowLeft className="size-4" />
                Back
              </Link>
            </Button>
          ) : (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="outline">
                  <ArrowLeft className="size-4" />
                  Back
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Go back?</AlertDialogTitle>
                  <AlertDialogDescription>
                    If you go back, the information entered on this step will be
                    lost. Are you sure?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleBack}>
                    Go back
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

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
            eventId={eventId}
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
            eventTitle={title}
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
            onSuccess={() => {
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
      </div>
    </main>
  )
}

export default ItineraryWizard
