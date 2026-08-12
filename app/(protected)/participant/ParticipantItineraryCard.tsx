'use client'

import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { EventContentDialog } from '@/components/event-content/EventContentDialog'
import { RetreatDayTabs } from '../admin/itinerary/new/RetreatDayTabs'
import { Retreat } from '../admin/itinerary/types'
import { ParticipantItineraryEvent } from './actions'

// "Today" here is the server's UTC calendar date, not the participant's own
// browser-local day or the retreat venue's local day, there's no venue
// timezone anywhere in the schema to be aware of yet. Known technical debt:
// only affects which tab opens by default, not what data is shown, and a
// venue-timezone column is a separate, larger piece of work.
const getUTCToday = (): string => new Date().toISOString().slice(0, 10)

const defaultSelectedDay = (retreat: Retreat): string => {
  const today = getUTCToday()
  return today >= retreat.startDate && today <= retreat.endDate
    ? today
    : retreat.startDate
}

type ParticipantItineraryCardProps = {
  retreat: Retreat
  events: ParticipantItineraryEvent[]
}

const ParticipantItineraryCard = ({
  retreat,
  events
}: ParticipantItineraryCardProps) => {
  const [selectedDay, setSelectedDay] = useState(() =>
    defaultSelectedDay(retreat)
  )
  // Same pattern as ItineraryPreviewCard.tsx on the admin side: a click on
  // the collapsed row opens the full content in EventContentDialog, its
  // built-in close button doubles as "go back" on mobile.
  const [contentEvent, setContentEvent] =
    useState<ParticipantItineraryEvent | null>(null)

  const dayEvents = events.filter((event) => event.day === selectedDay)

  return (
    <CardWrapper
      title={
        <span className="flex flex-col gap-2">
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
        <RetreatDayTabs
          retreat={retreat}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
        />

        <div className="flex flex-col gap-2">
          {dayEvents.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No events on this day.
            </p>
          ) : (
            dayEvents.map((event) => (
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
                className="cursor-pointer rounded-md border p-3"
              >
                <p className="font-medium">
                  {event.title} {event.isGroupEvent ? '(Group event)' : ''}
                </p>
                <p className="text-sm text-muted-foreground">
                  {event.startTime} - {event.endTime}
                </p>
              </div>
            ))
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

export default ParticipantItineraryCard
