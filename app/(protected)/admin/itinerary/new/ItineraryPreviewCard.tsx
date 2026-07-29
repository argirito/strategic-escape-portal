'use client'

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

// UTC-anchored on purpose, unlike the existing addOneDay helper in
// ItineraryWizardRetreatSection.tsx, so day arithmetic can't shift by one
// depending on the server's local timezone.
const getDaysInRange = (startDate: string, endDate: string): string[] => {
  const days: string[] = []
  let current = new Date(`${startDate}T00:00:00Z`)
  const end = new Date(`${endDate}T00:00:00Z`)

  while (current <= end) {
    days.push(current.toISOString().slice(0, 10))
    current = new Date(current.getTime() + 24 * 60 * 60 * 1000)
  }

  return days
}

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
  const days = getDaysInRange(retreat.startDate, retreat.endDate)

  // An event only shows here once it has a day AND at least one assigned
  // participant. In the current data model these two are always true or
  // false together (an event only gets a day once it has >= 1
  // participants_events row, see getEventsForRetreat), both are still
  // checked explicitly so the intent reads clearly on its own rather than
  // relying on that relationship. A title-only event that never reached a
  // successful participants-step save doesn't appear at all.
  const scheduledEvents = events.filter(
    (event) => event.day !== null && event.assignmentCount > 0
  )
  const dayEvents = scheduledEvents.filter((event) => event.day === selectedDay)

  const renderEvent = (event: ItineraryEvent) => {
    const isActive = event.id === activeEventId

    return (
      <div
        key={event.id}
        className={cn(
          'flex items-start justify-between gap-2 rounded-md border p-3',
          isActive && 'bg-brand-rose-100'
        )}
      >
        <div className="min-w-0">
          <p className="truncate font-medium">{event.title}</p>
          <p className="text-sm text-muted-foreground">
            {event.startTime} - {event.endTime}
          </p>
          {isActive && isOnParticipantsStep && (
            <p className="text-xs text-muted-foreground">
              Añadiendo participantes
            </p>
          )}
        </div>

        {(onEditClick || onCancelEditClick || onDeleteClick) && (
          <div className="flex shrink-0 gap-1">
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
        <div className="grid grid-cols-5 gap-2 bg-slate-200 p-3 rounded-lg">
          <div className="text-base font-medium col-span-5 pl-1">Days</div>
          {days.map((day) => (
            <Button
              key={day}
              onClick={() => {
                onSelectDay(day)
              }}
              variant={`${selectedDay === day ? 'default' : 'outline'}`}
            >
              {day.slice(5)}
            </Button>
          ))}
        </div>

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
    </CardWrapper>
  )
}
