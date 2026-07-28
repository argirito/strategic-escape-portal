'use client'

import { CalendarDays, Pencil, Trash2 } from 'lucide-react'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
  onDeleteClick
}: ItineraryPreviewCardProps) => {
  const days = getDaysInRange(retreat.startDate, retreat.endDate)
  const unscheduledEvents = events.filter((event) => event.day === null)
  const dayEvents = events.filter((event) => event.day === selectedDay)

  const renderEvent = (event: ItineraryEvent, unscheduled: boolean) => {
    const isActive = event.id === activeEventId

    return (
      <div
        key={event.id}
        className={cn(
          'flex items-start justify-between gap-2 rounded-md border p-3',
          unscheduled && 'border-brand-rose-700',
          isActive && 'bg-brand-rose-100'
        )}
      >
        <div className="min-w-0">
          <p className="truncate font-medium">{event.title}</p>
          {unscheduled ? (
            <p className="text-sm text-muted-foreground">
              Sin fecha asignada · no se guardará en el itinerario hasta
              completar el paso de participantes.
            </p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                {event.startTime} - {event.endTime}
              </p>
              {event.assignmentCount === 0 && (
                <p className="text-sm text-muted-foreground/70">
                  No hay participantes
                </p>
              )}
            </>
          )}
          {isActive && isOnParticipantsStep && (
            <p className="text-xs text-muted-foreground">
              Añadiendo participantes
            </p>
          )}
        </div>

        {(onEditClick || onDeleteClick) && (
          <div className="flex shrink-0 gap-1">
            {onEditClick && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Edit ${event.title}`}
                onClick={() => onEditClick(event)}
              >
                <Pencil className="size-4" />
              </Button>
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
        <span className="flex items-center gap-2">
          <CalendarDays className="size-4" />
          {retreat.name} ({retreat.startDate} to {retreat.endDate})
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        {unscheduledEvents.length > 0 && (
          <div className="flex flex-col gap-2">
            {unscheduledEvents.map((event) => renderEvent(event, true))}
          </div>
        )}

        <Tabs value={selectedDay} onValueChange={onSelectDay}>
          <div className="overflow-x-auto">
            <TabsList>
              {days.map((day) => (
                <TabsTrigger key={day} value={day}>
                  {day.slice(5)}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        </Tabs>

        <div className="flex flex-col gap-2">
          {dayEvents.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No events on this day.
            </p>
          ) : (
            dayEvents.map((event) => renderEvent(event, false))
          )}
        </div>
      </div>
    </CardWrapper>
  )
}
