'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, UserPlus } from 'lucide-react'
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
  ReusableEvent,
  Retreat,
  Stage
} from '../types'
import { deleteEvent, getEventAssignments } from './actions'
import { InviteParticipantModal } from './InviteParticipantModal'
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

const blankParticipantFields = (participants: Participant[]) => ({
  isGroupEvent: false,
  date: '',
  groupStart: '',
  groupEnd: '',
  rows: resetParticipantRows(participants)
})

// Route helpers, one place for the URL shape so every navigation point
// agrees on it.
const ITINERARIES_URL = '/admin/itinerary/itineraries'
const newEventUrl = (retreatId: string) =>
  `${ITINERARIES_URL}/${retreatId}/events/new`
// linked communicates "this event was reached via Link event" explicitly,
// rather than edit/page.tsx trying to reconstruct that from events.retreatId
// vs the current retreat (which only holds for a cross-retreat link, a
// same-retreat link has retreatId === retreat.id and looks identical to a
// native event without this). Every call below that continues editing the
// same already-linked event forwards isGroupEventLocked back in here so the
// lock survives Back/Next round trips within one continuous edit session.
const eventEditUrl = (
  retreatId: string,
  eventId: string,
  step: 'details' | 'assign',
  linked?: boolean
) =>
  `${ITINERARIES_URL}/${retreatId}/events/${eventId}/edit?step=${step}${linked ? '&linked=1' : ''}`

// A pending confirmation for the "discard unsaved changes?" dialog, shared by
// two triggers: clicking edit on a different event, and clicking cancel on
// the one currently being edited. Both need the same confirmation, just a
// different destination once confirmed.
type PendingDiscardAction =
  | { type: 'edit'; event: ItineraryEvent }
  | { type: 'cancel' }

const ItineraryWizard = ({
  retreats,
  participants,
  bookingsByParticipant,
  initialStage,
  initialRetreat,
  initialEventId,
  initialEvents,
  initialAvailableParticipants,
  initialCanProceedToEvents,
  initialReusableEvents,
  initialIsGroupEventLocked
}: {
  retreats: Retreat[]
  participants: Participant[]
  bookingsByParticipant: Record<string, Booking[]>
  initialStage: Stage
  initialRetreat: Retreat | null
  initialEventId: string | null
  initialEvents: ItineraryEvent[]
  initialAvailableParticipants: Participant[]
  initialCanProceedToEvents: boolean
  initialReusableEvents: ReusableEvent[]
  initialIsGroupEventLocked: boolean
}) => {
  const router = useRouter()

  // stage / selectedRetreat / eventId / canProceedToEvents are resolved
  // server-side from the URL (see the three page.tsx files under
  // itinerary/itineraries/) and never change within a single mount: every
  // wizard-step transition in this app navigates to a different route,
  // which always remounts this component fresh with new initial* props.
  // There is no in-place "switch step" interaction left to model as client
  // state for these. Keeping canProceedToEvents a plain read (not
  // useState) matters: router.refresh() re-renders this Server Component
  // tree with fresh props without a full remount, a useState-seeded copy
  // would not pick that up (its initializer only runs on mount), a plain
  // read does.
  const stage = initialStage
  const selectedRetreat = initialRetreat
  const eventId = initialEventId
  const canProceedToEvents = initialCanProceedToEvents
  // Whether isGroupEvent is inherited from a linked event and must not be
  // changed (R5 of the event reuse feature: "inherited as-is"). Same plain
  // read reasoning as the other initial* values above.
  const isGroupEventLocked = initialIsGroupEventLocked

  const editingEvent = eventId
    ? (initialEvents.find((event) => event.id === eventId) ?? null)
    : null
  const editingEventScheduled = Boolean(
    editingEvent?.day && editingEvent.assignmentCount > 0
  )

  const [title, setTitle] = useState(editingEvent?.title ?? '')
  const [description, setDescription] = useState(
    editingEvent?.description ?? ''
  )
  const [imageUrl, setImageUrl] = useState(editingEvent?.imageUrl ?? '')

  const [isGroupEvent, setIsGroupEvent] = useState(
    editingEvent?.isGroupEvent ?? false
  )
  const [date, setDate] = useState(
    editingEventScheduled ? (editingEvent?.day ?? '') : ''
  )
  const [groupStart, setGroupStart] = useState(
    editingEventScheduled && editingEvent?.isGroupEvent
      ? (editingEvent.startTime ?? '')
      : ''
  )
  const [groupEnd, setGroupEnd] = useState(
    editingEventScheduled && editingEvent?.isGroupEvent
      ? (editingEvent.endTime ?? '')
      : ''
  )

  const [rows, setRows] = useState<ParticipantRow[]>(() =>
    resetParticipantRows(participants)
  )

  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Baselines for the "unsaved data" check on edit-click/cancel-click: the
  // state a form was loaded with, blank for a new event, the event's real
  // values for edit mode. Rows start blank here even for a scheduled event
  // being edited, matching the rows state above, they're filled in together
  // by the assignment-preload effect below, once that resolves, so there's
  // no false "unsaved changes" flash while it's still loading.
  const [baselineEventFields] = useState<EventFieldsSnapshot>({
    title: editingEvent?.title ?? '',
    description: editingEvent?.description ?? '',
    imageUrl: editingEvent?.imageUrl ?? ''
  })
  const [baselineParticipantFields, setBaselineParticipantFields] =
    useState<ParticipantFieldsSnapshot>(() => blankParticipantFields(participants))

  const [events, setEvents] = useState<ItineraryEvent[]>(initialEvents)
  const [availableParticipants, setAvailableParticipants] = useState<
    Participant[]
  >(initialAvailableParticipants)
  const [selectedDay, setSelectedDay] = useState(
    editingEventScheduled
      ? (editingEvent?.day ?? '')
      : (selectedRetreat?.startDate ?? '')
  )
  const [pendingDiscardAction, setPendingDiscardAction] =
    useState<PendingDiscardAction | null>(null)
  const [deleteTargetEvent, setDeleteTargetEvent] =
    useState<ItineraryEvent | null>(null)
  const [inviteModalOpen, setInviteModalOpen] = useState(false)
  // Set when "Create a copy" prefills the event details form from a source
  // event (see handleReuseEvent below), so the Next button can require the
  // title to actually change before proceeding (R6: a copy needs a title
  // distinct from the original, validated in the UI only).
  const [copySourceTitle, setCopySourceTitle] = useState<string | null>(null)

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

  // Preloads the per-participant assignment rows for a scheduled event being
  // edited. This is the one piece of edit-mode data that genuinely can't be
  // resolved server-side without duplicating the row-building logic there,
  // everything else (title/description/isGroupEvent/day/time range) already
  // comes from initialEvents. Depends only on eventId, a prop that's fixed
  // for the lifetime of this mount, so this runs exactly once, no ref-based
  // bookkeeping needed to avoid re-processing.
  useEffect(() => {
    if (!eventId || !editingEventScheduled || !editingEvent) return

    let cancelled = false

    getEventAssignments(eventId).then((result) => {
      if (cancelled || result.status !== 'success') return

      const assignmentByParticipant = new Map(
        result.assignments.map((assignment) => [
          assignment.participantId,
          assignment
        ])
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

      setRows(preloadedRows)
      setBaselineParticipantFields({
        isGroupEvent: editingEvent.isGroupEvent,
        date: editingEvent.day ?? '',
        groupStart: editingEvent.isGroupEvent
          ? (editingEvent.startTime ?? '')
          : '',
        groupEnd: editingEvent.isGroupEvent
          ? (editingEvent.endTime ?? '')
          : '',
        rows: preloadedRows
      })
    })

    return () => {
      cancelled = true
    }
    // eventId alone identifies this mount's target event, the other values
    // this closes over come from props/participants that are stable for the
    // same reason.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId])

  // Keeps the assignment table in sync with a participant invited mid-wizard
  // through the reuse picker's modal (Piece B): that invite calls
  // router.refresh(), which delivers a fresh participants prop, but rows is
  // client state seeded once at mount, its useState initializer doesn't
  // re-run just because a prop changed. Without this, a newly invited
  // participant has no row and never appears in the table until a real
  // remount (e.g. a manual reload). Appends a blank row for anyone in
  // participants not yet tracked in rows, added to both rows and its
  // baseline together so the new row isn't flagged as an unsaved change on
  // its own.
  //
  // Known gap, left as-is: for a scheduled event, the assignment-preload
  // effect above depends only on eventId and can still be in flight when
  // this fires. If its getEventAssignments() call resolves after an invite
  // lands here, its own setRows/setBaselineParticipantFields call overwrites
  // both with a snapshot built from the participants list it closed over at
  // mount, undoing this sync for that one race window.
  const buildMissingRows = (existingRows: ParticipantRow[]): ParticipantRow[] => {
    const trackedIds = new Set(existingRows.map((row) => row.participantId))
    return participants
      .filter((participant) => !trackedIds.has(participant.id))
      .map((participant) => ({
        participantId: participant.id,
        excluded: false,
        startTime: '',
        endTime: ''
      }))
  }

  useEffect(() => {
    // Deferred to a microtask, same reasoning as elsewhere in this
    // codebase: react-hooks/set-state-in-effect flags setState called
    // straight in an effect body, not from a callback the effect merely
    // schedules. Two independent functional updates within it, not one
    // nested inside the other's updater: an updater function must stay
    // pure, React (StrictMode/dev) invokes it twice to check for that,
    // nesting a second setState call inside one would double-add the row.
    Promise.resolve().then(() => {
      setRows((prevRows) => {
        const missing = buildMissingRows(prevRows)
        return missing.length === 0 ? prevRows : [...prevRows, ...missing]
      })
      setBaselineParticipantFields((prevBaseline) => {
        const missing = buildMissingRows(prevBaseline.rows)
        return missing.length === 0
          ? prevBaseline
          : { ...prevBaseline, rows: [...prevBaseline.rows, ...missing] }
      })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [participants])

  const confirmEdit = (event: ItineraryEvent) => {
    if (!selectedRetreat) return
    router.push(eventEditUrl(selectedRetreat.id, event.id, 'details'))
  }

  const handleEditClick = (event: ItineraryEvent) => {
    if (hasUnsavedChanges) {
      setPendingDiscardAction({ type: 'edit', event })
      return
    }
    confirmEdit(event)
  }

  const handleCancelEditClick = () => {
    if (!selectedRetreat) return
    if (hasUnsavedChanges) {
      setPendingDiscardAction({ type: 'cancel' })
      return
    }
    router.push(newEventUrl(selectedRetreat.id))
  }

  const confirmPendingDiscard = () => {
    if (!pendingDiscardAction) return
    if (pendingDiscardAction.type === 'edit') {
      confirmEdit(pendingDiscardAction.event)
    } else if (selectedRetreat) {
      router.push(newEventUrl(selectedRetreat.id))
    }
    setPendingDiscardAction(null)
  }

  const handleDeleteClick = (event: ItineraryEvent) => {
    setDeleteTargetEvent(event)
  }

  const confirmDelete = async () => {
    if (!deleteTargetEvent) return

    const target = deleteTargetEvent
    setDeleteTargetEvent(null)

    const result = await deleteEvent(target.id)
    if (result.status !== 'success') return

    if (target.id === eventId) {
      // The event being edited was just deleted from under it, the whole
      // form is stale, navigate back to a blank new-event state (a fresh
      // mount, correct data by construction) rather than trying to reset
      // this instance's own fields in place.
      if (selectedRetreat) router.push(newEventUrl(selectedRetreat.id))
      return
    }

    // Deleting a different event than the one being edited doesn't
    // navigate, this instance stays mounted, update its events list in
    // place, the exact change is already known, no need to re-fetch it.
    setEvents((prev) => prev.filter((event) => event.id !== target.id))
  }

  // "Link event" skips createEvent() entirely and jumps straight to the
  // assign step using the existing eventId, no new events row is created
  // (R5). Everything that step needs (title/description/isGroupEvent) comes
  // from that route's own data loading (edit/page.tsx resolves the event
  // directly by id and, if it isn't in this retreat's list yet, synthesizes
  // an entry from it), not from anything carried over in this mount's state.
  //
  // "Create a copy" stays on this same mount and step: prefills the
  // existing Event details form with the source event's fields (R6),
  // isGroupEvent included so it defaults to the original's value but stays
  // editable via the participants step's own Switch, exactly like a
  // brand-new event's would be. imageUrl is copied as the same string
  // as-is, no new Blob object, this codebase has no image upload
  // integration to duplicate yet (R9, scoped down for that reason).
  const handleReuseEvent = (event: ReusableEvent, mode: 'link' | 'copy') => {
    if (!selectedRetreat) return

    if (mode === 'link') {
      router.push(eventEditUrl(selectedRetreat.id, event.id, 'assign', true))
      return
    }

    setTitle(event.title)
    setDescription(event.description)
    setImageUrl(event.imageUrl ?? '')
    setIsGroupEvent(event.isGroupEvent)
    setCopySourceTitle(event.title)
  }

  const handleBack = () => {
    if (stage === 'event') {
      router.push(ITINERARIES_URL)
      return
    }
    if (stage === 'participants') {
      if (!selectedRetreat || !eventId) return
      router.push(
        eventEditUrl(selectedRetreat.id, eventId, 'details', isGroupEventLocked)
      )
      return
    }
  }

  return (
    <main className="min-h-screen bg-brand-rose-300 px-4 py-12">
      <div
        className={cn(
          'mx-auto flex flex-col gap-8',
          stage === 'retreat'
            ? 'max-w-xl'
            : // 'event' needs more than max-w-6xl: the reuse picker
              // (lg:w-80) and the event form now sit side by side inside
              // their own column (see the lg:max-w-5xl below), on top of
              // the retreat sidebar next to that, max-w-6xl left the form
              // squeezed under 450px wide.
              stage === 'event'
              ? 'max-w-[90rem]'
              : 'max-w-6xl'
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
            onAdvanceToEvent={(retreat) =>
              router.push(newEventUrl(retreat.id))
            }
          />
        )}

        {stage !== 'retreat' && selectedRetreat && canProceedToEvents && (
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
            <div
              className={cn(
                'flex-1',
                // 'event' needs more room than 'participants': it's not
                // just the Tiptap editor + cover upload instead of the
                // original narrow title/description form, the reuse
                // picker (lg:w-80) also sits side by side with that form
                // now (ItineraryWizardEventSection.tsx) instead of
                // stacked, lg:max-w-3xl left the form under 450px wide.
                stage === 'event'
                  ? 'lg:max-w-5xl'
                  : stage === 'participants'
                    ? 'lg:max-w-3xl'
                    : 'lg:max-w-xl'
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
                  onEventCreated={(id) => {
                    router.push(
                      eventEditUrl(selectedRetreat.id, id, 'assign', isGroupEventLocked)
                    )
                  }}
                  initialReusableEvents={initialReusableEvents}
                  onReuse={handleReuseEvent}
                  copySourceTitle={copySourceTitle}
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
                  onSuccess={() => {
                    router.push(newEventUrl(selectedRetreat.id))
                  }}
                  includedRows={includedRows}
                  eventId={eventId}
                  availableParticipants={availableParticipants}
                  onParticipantReassigned={(participant) => {
                    setAvailableParticipants((prev) =>
                      prev.filter((candidate) => candidate.id !== participant.id)
                    )
                  }}
                  isGroupEventLocked={isGroupEventLocked}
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
                onCancelEditClick={handleCancelEditClick}
                onDeleteClick={handleDeleteClick}
              />
            </div>
          </div>
        )}
      </div>

      {/* Re-checked on every entry to the events wizard (creation redirect
          or re-entering from the retreat list), not just once at creation,
          see Feature 3.1's QA fix. No wizard content renders behind this,
          every dismissal path (Cancel, Escape, outside click) converges on
          the same "Go back" outcome via onOpenChange, there is no way to
          silently land on the wizard content without choosing one of the
          two actions below. */}
      <AlertDialog
        open={Boolean(
          stage !== 'retreat' && selectedRetreat && !canProceedToEvents
        )}
        onOpenChange={(open) => {
          if (!open) router.push(ITINERARIES_URL)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>No participants available</AlertDialogTitle>
            <AlertDialogDescription>
              Add at least one participant before creating events for this
              retreat.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Go back</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                // AlertDialogAction is Radix's DialogPrimitive.Close under
                // the hood, it always closes this AlertDialog on click.
                // Left unchecked, that fires the onOpenChange(false) above
                // and navigates to ITINERARIES_URL, undoing the open we're
                // about to do in the same click. preventDefault stops
                // Radix's own close, leaving only ours (the invite modal).
                event.preventDefault()
                setInviteModalOpen(true)
              }}
            >
              <UserPlus className="size-4" />
              Invite a participant
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {selectedRetreat && (
        <InviteParticipantModal
          retreat={selectedRetreat}
          open={inviteModalOpen}
          onOpenChange={setInviteModalOpen}
        />
      )}

      <AlertDialog
        open={pendingDiscardAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDiscardAction(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes on this step.{' '}
              {pendingDiscardAction?.type === 'edit'
                ? 'Editing a different event now'
                : 'Canceling now'}{' '}
              will lose them. Are you sure?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmPendingDiscard}>
              {pendingDiscardAction?.type === 'edit'
                ? 'Discard and edit'
                : 'Discard changes'}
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
