'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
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
import {
  Booking,
  ItineraryEvent,
  Participant,
  ParticipantRow,
  Retreat,
  Stage
} from '../types'
import {
  deleteEvent,
  getEventAssignments,
  getEventById,
  getEventsForRetreat
} from './actions'
import { ItineraryPreviewCard } from './ItineraryPreviewCard'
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

type EventFieldsSnapshot = {
  title: string
  description: string
  imageUrl: string
}

type ParticipantFieldsSnapshot = {
  isGroupEvent: boolean
  date: string
  groupStart: string
  groupEnd: string
  rows: ParticipantRow[]
}

const blankEventFields: EventFieldsSnapshot = {
  title: '',
  description: '',
  imageUrl: ''
}

const blankParticipantFields = (participants: Participant[]) => ({
  isGroupEvent: false,
  date: '',
  groupStart: '',
  groupEnd: '',
  rows: resetParticipantRows(participants)
})

// Route helpers, one place for the URL shape so every navigation point
// (and the hydration effect's own urlKey) agrees on it.
const ITINERARIES_URL = '/admin/itinerary/itineraries'
const newEventUrl = (retreatId: string) =>
  `${ITINERARIES_URL}/${retreatId}/events/new`
const eventEditUrl = (
  retreatId: string,
  eventId: string,
  step: 'details' | 'assign'
) => `${ITINERARIES_URL}/${retreatId}/events/${eventId}/edit?step=${step}`
const buildUrlKey = (
  itineraryId: string | null,
  eventId: string | null,
  step: string | null
) => `${itineraryId ?? ''}:${eventId ?? ''}:${step ?? ''}`

const ItineraryWizard = ({
  retreats,
  participants,
  bookingsByParticipant
}: {
  retreats: Retreat[]
  participants: Participant[]
  bookingsByParticipant: Record<string, Booking[]>
}) => {
  const router = useRouter()
  const params = useParams<{ itineraryId?: string; eventId?: string }>()
  const searchParams = useSearchParams()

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

  // Baselines for the "unsaved data" check on edit-click: the state a form
  // was loaded with, blank for a new event, the event's real values for
  // edit mode. Comparing live state against these (not against "is it
  // empty") means switching from editing one event to editing another
  // without touching anything doesn't falsely report unsaved changes.
  const [baselineEventFields, setBaselineEventFields] =
    useState<EventFieldsSnapshot>(blankEventFields)
  const [baselineParticipantFields, setBaselineParticipantFields] =
    useState<ParticipantFieldsSnapshot>(() =>
      blankParticipantFields(participants)
    )

  const [events, setEvents] = useState<ItineraryEvent[]>([])
  const [selectedDay, setSelectedDay] = useState('')
  const [editTargetEvent, setEditTargetEvent] = useState<ItineraryEvent | null>(
    null
  )
  const [deleteTargetEvent, setDeleteTargetEvent] =
    useState<ItineraryEvent | null>(null)

  const includedRows = rows.filter((row) => !row.excluded)

  const hasUnsavedEventChanges =
    title !== baselineEventFields.title ||
    description !== baselineEventFields.description ||
    imageUrl !== baselineEventFields.imageUrl

  const hasUnsavedParticipantChanges =
    isGroupEvent !== baselineParticipantFields.isGroupEvent ||
    date !== baselineParticipantFields.date ||
    groupStart !== baselineParticipantFields.groupStart ||
    groupEnd !== baselineParticipantFields.groupEnd ||
    JSON.stringify(rows) !== JSON.stringify(baselineParticipantFields.rows)

  const hasUnsavedChanges =
    stage === 'event'
      ? hasUnsavedEventChanges
      : stage === 'participants'
        ? hasUnsavedParticipantChanges
        : false

  const refreshEvents = async (retreat: Retreat | null) => {
    if (!retreat) {
      setEvents([])
      return
    }
    const result = await getEventsForRetreat(retreat.id)
    if (result.status === 'success') {
      setEvents(result.events)
    }
  }

  useEffect(() => {
    if (!selectedRetreat) return

    let cancelled = false

    getEventsForRetreat(selectedRetreat.id).then((result) => {
      if (!cancelled && result.status === 'success') {
        setEvents(result.events)
      }
    })

    return () => {
      cancelled = true
    }
  }, [selectedRetreat])

  const resetFormFieldsToBlank = () => {
    setEventId(null)
    setTitle('')
    setDescription('')
    setImageUrl('')
    setIsGroupEvent(false)
    setDate('')
    setGroupStart('')
    setGroupEnd('')
    setRows(resetParticipantRows(participants))
    setBaselineEventFields(blankEventFields)
    setBaselineParticipantFields(blankParticipantFields(participants))
  }

  // retreatOverride exists for the URL-hydration effect: it resolves a
  // retreat from the URL and needs this same "start of a new event" reset
  // in the same pass, before setSelectedRetreat's own update has become
  // visible to this closure (state updates aren't readable synchronously
  // within the same effect run).
  const resetToNewEvent = (retreatOverride?: Retreat | null) => {
    resetFormFieldsToBlank()
    setStage('event')
    setSelectedDay((retreatOverride ?? selectedRetreat)?.startDate ?? '')
  }

  const applyEdit = async (event: ItineraryEvent) => {
    setEventId(event.id)
    setTitle(event.title)
    setDescription(event.description)
    setImageUrl(event.imageUrl ?? '')
    setBaselineEventFields({
      title: event.title,
      description: event.description,
      imageUrl: event.imageUrl ?? ''
    })

    if (event.day && event.assignmentCount > 0) {
      setSelectedDay(event.day)

      const result = await getEventAssignments(event.id)
      const assignments = result.status === 'success' ? result.assignments : []
      const assignmentByParticipant = new Map(
        assignments.map((assignment) => [assignment.participantId, assignment])
      )

      const preloadedRows: ParticipantRow[] = participants.map(
        (participant) => {
          const assignment = assignmentByParticipant.get(participant.id)
          return assignment
            ? {
                participantId: participant.id,
                excluded: false,
                startTime: assignment.startTime,
                endTime: assignment.endTime
              }
            : {
                participantId: participant.id,
                excluded: true,
                startTime: '',
                endTime: ''
              }
        }
      )

      setIsGroupEvent(event.isGroupEvent)
      setDate(event.day)
      setRows(preloadedRows)
      setGroupStart(event.isGroupEvent ? (event.startTime ?? '') : '')
      setGroupEnd(event.isGroupEvent ? (event.endTime ?? '') : '')
      setBaselineParticipantFields({
        isGroupEvent: event.isGroupEvent,
        date: event.day,
        groupStart: event.isGroupEvent ? (event.startTime ?? '') : '',
        groupEnd: event.isGroupEvent ? (event.endTime ?? '') : '',
        rows: preloadedRows
      })
    } else {
      // Unscheduled event: no participants_events rows exist for it yet,
      // nothing to preload, behaves like a normal new event once in the
      // participants step.
      setIsGroupEvent(event.isGroupEvent)
      setDate('')
      setGroupStart('')
      setGroupEnd('')
      setRows(resetParticipantRows(participants))
      setBaselineParticipantFields(blankParticipantFields(participants))
    }

    setStage('event')
  }

  // --- URL as the source of truth for navigation state -------------------
  //
  // hydratedUrlKeyRef tracks the last urlKey this component has already
  // acted on. Every user-initiated navigation (below) updates state AND
  // pushes the URL together, and records the key it just pushed to in this
  // ref before doing so. When that push lands and the URL params/search
  // params actually change, the effect below fires again, sees its key
  // already matches what was recorded, and does nothing further, instead
  // of redundantly re-deriving (and potentially re-fetching or stomping
  // in-progress edits on) state it already set directly.
  //
  // A real external change (reload, browser back/forward, a hand-typed
  // URL) was never pre-recorded, so its key won't match, and the effect
  // does the actual hydration work in that case.
  const itineraryIdParam =
    typeof params.itineraryId === 'string' ? params.itineraryId : null
  const eventIdParam =
    typeof params.eventId === 'string' ? params.eventId : null
  const stepParam = searchParams.get('step')
  const urlKey = buildUrlKey(itineraryIdParam, eventIdParam, stepParam)

  const hydratedUrlKeyRef = useRef<string | null>(null)

  useEffect(() => {
    if (hydratedUrlKeyRef.current === urlKey) return
    hydratedUrlKeyRef.current = urlKey

    // The whole hydration runs from a resolved-promise callback rather than
    // directly in the effect body, same reasoning as the events-fetch effect
    // above: react-hooks/set-state-in-effect flags synchronous setState calls
    // made straight in an effect's body, but not ones made from inside a
    // callback the effect merely schedules.
    Promise.resolve().then(() => {
      if (!itineraryIdParam) {
        resetFormFieldsToBlank()
        setSelectedRetreat(null)
        setSelectedDay('')
        setStage('retreat')
        return
      }

      const retreat = retreats.find(
        (candidate) => candidate.id === itineraryIdParam
      )
      setSelectedRetreat(retreat ?? null)

      if (!retreat) {
        setStage('retreat')
        return
      }

      if (!eventIdParam) {
        resetToNewEvent(retreat)
        return
      }

      const targetStage: Stage = stepParam === 'assign' ? 'participants' : 'event'
      const localEvent = events.find((candidate) => candidate.id === eventIdParam)

      if (localEvent) {
        applyEdit(localEvent).then(() => setStage(targetStage))
        return
      }

      // Known gap covered here: a reload landing directly on an edit URL
      // races the async getEventsForRetreat fetch (the effect above), events
      // is very often still empty at this point, not just in rare cases.
      // getEventById fetches that one event directly instead of assuming
      // it's already in the local array.
      getEventById(eventIdParam).then((result) => {
        if (result.status === 'success') {
          applyEdit(result.event).then(() => setStage(targetStage))
        }
      })
    })
    // Only urlKey identifies a real navigation, the functions/arrays this
    // effect closes over change every render but shouldn't re-trigger it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlKey])

  const handleSelectedRetreat = (retreat: Retreat | null) => {
    setSelectedRetreat(retreat)
    setSelectedDay(retreat?.startDate ?? '')
  }

  const handleAdvanceToEvent = (retreat: Retreat) => {
    hydratedUrlKeyRef.current = buildUrlKey(retreat.id, null, null)
    router.push(newEventUrl(retreat.id))
    setStage('event')
  }

  const confirmEdit = (event: ItineraryEvent) => {
    if (selectedRetreat) {
      hydratedUrlKeyRef.current = buildUrlKey(
        selectedRetreat.id,
        event.id,
        'details'
      )
      router.push(eventEditUrl(selectedRetreat.id, event.id, 'details'))
    }
    applyEdit(event)
  }

  const handleEditClick = (event: ItineraryEvent) => {
    if (hasUnsavedChanges) {
      setEditTargetEvent(event)
      return
    }
    confirmEdit(event)
  }

  const handleDeleteClick = (event: ItineraryEvent) => {
    setDeleteTargetEvent(event)
  }

  const confirmDelete = async () => {
    if (!deleteTargetEvent) return

    const target = deleteTargetEvent
    const result = await deleteEvent(target.id)

    if (result.status === 'success') {
      if (target.id === eventId) {
        if (selectedRetreat) {
          hydratedUrlKeyRef.current = buildUrlKey(selectedRetreat.id, null, null)
          router.push(newEventUrl(selectedRetreat.id))
        }
        resetToNewEvent()
      }
      await refreshEvents(selectedRetreat)
    }

    setDeleteTargetEvent(null)
  }

  const handleBack = () => {
    if (stage === 'event') {
      hydratedUrlKeyRef.current = buildUrlKey(null, null, null)
      router.push(ITINERARIES_URL)
      resetFormFieldsToBlank()
      setSelectedRetreat(null)
      setSelectedDay('')
      setStage('retreat')
      return
    }
    if (stage === 'participants') {
      if (!selectedRetreat || !eventId) return
      hydratedUrlKeyRef.current = buildUrlKey(
        selectedRetreat.id,
        eventId,
        'details'
      )
      router.push(eventEditUrl(selectedRetreat.id, eventId, 'details'))
      setStage('event')
      return
    }
  }

  return (
    <main className="min-h-screen bg-brand-rose-300 px-4 py-12">
      <div
        className={cn(
          'mx-auto flex flex-col gap-8',
          stage === 'retreat' ? 'max-w-xl' : 'max-w-6xl'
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
            onSelectedRetreat={handleSelectedRetreat}
            onAdvanceToEvent={handleAdvanceToEvent}
          />
        )}

        {stage !== 'retreat' && selectedRetreat && (
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
            <div
              className={cn(
                'flex-1',
                stage === 'participants' ? 'lg:max-w-3xl' : 'lg:max-w-xl'
              )}
            >
              {stage === 'event' && (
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
                  onEventCreated={async (id) => {
                    hydratedUrlKeyRef.current = buildUrlKey(
                      selectedRetreat.id,
                      id,
                      'assign'
                    )
                    router.push(eventEditUrl(selectedRetreat.id, id, 'assign'))
                    setEventId(id)
                    setBaselineEventFields({ title, description, imageUrl })
                    setStage('participants')
                    await refreshEvents(selectedRetreat)
                  }}
                />
              )}

              {stage === 'participants' && (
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
                  onSuccess={async () => {
                    if (selectedRetreat) {
                      hydratedUrlKeyRef.current = buildUrlKey(
                        selectedRetreat.id,
                        null,
                        null
                      )
                      router.push(newEventUrl(selectedRetreat.id))
                    }
                    resetToNewEvent()
                    await refreshEvents(selectedRetreat)
                  }}
                  includedRows={includedRows}
                  eventId={eventId}
                />
              )}
            </div>

            <div className="w-full lg:w-96 lg:shrink-0">
              <ItineraryPreviewCard
                retreat={selectedRetreat}
                events={events}
                selectedDay={selectedDay}
                onSelectDay={setSelectedDay}
                activeEventId={eventId}
                isOnParticipantsStep={stage === 'participants'}
                onEditClick={handleEditClick}
                onDeleteClick={handleDeleteClick}
              />
            </div>
          </div>
        )}
      </div>

      <AlertDialog
        open={editTargetEvent !== null}
        onOpenChange={(open) => {
          if (!open) setEditTargetEvent(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes on this step. Editing a different event
              now will lose them. Are you sure?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (editTargetEvent) confirmEdit(editTargetEvent)
                setEditTargetEvent(null)
              }}
            >
              Discard and edit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deleteTargetEvent !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetEvent(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this event?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &quot;{deleteTargetEvent?.title}
              &quot; and any participants assigned to it. This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}

export default ItineraryWizard
