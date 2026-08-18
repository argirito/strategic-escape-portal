'use client'

import { useState } from 'react'
import { CalendarDays, Pencil, Trash2, X } from 'lucide-react'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { ItineraryEvent, Retreat } from '../types'
import { RetreatDayTabs } from './RetreatDayTabs'
import { EventContentDialog } from '@/components/event-content/EventContentDialog'

type ItineraryPreviewCardProps = {
  retreat: Retreat
  events: ItineraryEvent[]
  selectedDay: string
  onSelectDay: (day: string) => void
  activeEventId: string | null
  isOnParticipantsStep: boolean
  // Optional on purpose: a future read-only, participant-facing reuse of
  // this card renders it without these, so it never touches admin actions.
  onEditClick?: (event: ItineraryEvent) => void
  // Shown instead of onEditClick's pencil for whichever card is currently
  // being edited, editing something that's already open for editing isn't
  // a meaningful action, canceling it is.
  onCancelEditClick?: () => void
  onDeleteClick?: (event: ItineraryEvent) => void
}

export const ItineraryPreviewCard = ({
  retreat,
  events,
  selectedDay,
  onSelectDay,
  activeEventId,
  isOnParticipantsStep,
  onEditClick,
  onCancelEditClick,
  onDeleteClick
}: ItineraryPreviewCardProps) => {
  // An event only shows here once it has a day AND at least one assigned
  // participant. In the current data model these two are always true or
  // false together (an event only gets a day once it has >= 1
  // participants_events row, see getEventsForRetreat), both are still
  // checked explicitly so the intent reads clearly on its own rather than
  // relying on that relationship. A title-only event that never reached a
  // successful participants-step save doesn't appear at all here, see
  // activeUnscheduledEvent below for why it still needs to be reachable.
  const scheduledEvents = events.filter(
    (event) => event.day !== null && event.assignmentCount > 0
  )
  const dayEvents = scheduledEvents.filter((event) => event.day === selectedDay)

  // A brand-new event (just created, or just linked via reuse) has no day
  // and no assignments yet the first time it reaches the participants step,
  // so it's excluded from scheduledEvents above by design, it isn't
  // scheduled anywhere yet. But that's also the only event this card's
  // Cancel editing action could reach, and without a card to put that
  // action on, pressing Back from the participants step (which keeps
  // eventId, just moves the step) left it with no way back to the reuse
  // picker short of leaving the wizard entirely. Surfaced as its own
  // one-off row, independent of the day tabs, since it doesn't have a day
  // to file it under, isOnParticipantsStep keeps it from also appearing
  // while filling in the event's own details.
  const activeUnscheduledEvent =
    isOnParticipantsStep && activeEventId
      ? (events.find(
          (event) =>
            event.id === activeEventId && !scheduledEvents.includes(event)
        ) ?? null)
      : null

  // Requirement 17: clicking an event row anywhere outside the edit/cancel/
  // delete icons opens the full content Dialog. Those icon buttons stop
  // propagation below so their own clicks never also open it.
  const [contentEvent, setContentEvent] = useState<ItineraryEvent | null>(null)

  const renderEvent = (event: ItineraryEvent) => {
    const isActive = event.id === activeEventId

    return (
      <div
        key={event.id}
        role="button"
        tabIndex={0}
        onClick={() => setContentEvent(event)}
        onKeyDown={(keyboardEvent) => {
          if (keyboardEvent.key === 'Enter' || keyboardEvent.key === ' ') {
            setContentEvent(event)
          }
        }}
        className={cn(
          'flex cursor-pointer items-start justify-between gap-2 rounded-md border p-3',
          isActive && 'bg-brand-rose-100'
        )}
      >
        <div className="min-w-0">
          <p className="truncate font-medium">
            {event.title} {event.isGroupEvent ? '(Group event)' : ''}{' '}
          </p>
          {event.startTime && event.endTime ? (
            <p className="text-sm text-muted-foreground">
              {event.startTime} - {event.endTime}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Not saved yet</p>
          )}
        </div>

        {(onEditClick || onCancelEditClick || onDeleteClick) && (
          <div
            className="flex shrink-0 gap-1"
            onClick={(iconAreaEvent) => iconAreaEvent.stopPropagation()}
          >
            {isActive && onCancelEditClick ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Cancel editing ${event.title}`}
                    onClick={onCancelEditClick}
                  >
                    <X className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Cancel editing</TooltipContent>
              </Tooltip>
            ) : (
              onEditClick && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Edit ${event.title}`}
                  onClick={() => onEditClick(event)}
                >
                  <Pencil className="size-4" />
                </Button>
              )
            )}
            {onDeleteClick && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Delete ${event.title}`}
                onClick={() => onDeleteClick(event)}
              >
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <CardWrapper
      title={
        <span className="flex flex-col  gap-2">
          <div className="flex items-center gap-2 text-xl">
            <CalendarDays className="size-4" />
            {retreat.name}
          </div>
          <div className="text-medium">
            ({retreat.startDate} to {retreat.endDate})
          </div>
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        {activeUnscheduledEvent && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-muted-foreground">
              Currently editing
            </p>
            {renderEvent(activeUnscheduledEvent)}
          </div>
        )}

        <RetreatDayTabs
          retreat={retreat}
          selectedDay={selectedDay}
          onSelectDay={onSelectDay}
        />

        <div className="flex flex-col gap-2">
          {dayEvents.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No events on this day.
            </p>
          ) : (
            dayEvents.map((event) => renderEvent(event))
          )}
        </div>
      </div>

      <EventContentDialog
        event={contentEvent}
        onOpenChange={(open) => {
          if (!open) setContentEvent(null)
        }}
      />
    </CardWrapper>
  )
}
