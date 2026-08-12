'use client'

import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { EventContentView } from '@/components/event-content/EventContentView'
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
              <div key={event.id} className="flex flex-col gap-3 rounded-md border p-3">
                <div>
                  <p className="font-medium">
                    {event.title} {event.isGroupEvent ? '(Group event)' : ''}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {event.startTime} - {event.endTime}
                  </p>
                </div>
                {/* Always expanded, no Dialog, requirement 21: unlike the
                    admin view (a click opens EventContentDialog), the
                    participant sees cover + content directly in the card. */}
                <EventContentView
                  description={event.description}
                  imageUrl={event.imageUrl}
                />
              </div>
            ))
          )}
        </div>
      </div>
    </CardWrapper>
  )
}

export default ParticipantItineraryCard
