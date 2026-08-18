'use client'

import { useState, useTransition } from 'react'
import { Copy, Info } from 'lucide-react'
import { getReusableEvents } from './actions'
import { EventReuseFilter, ReusableEvent, Retreat } from '../types'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip'

type EventReusePickerProps = {
  currentRetreat: Retreat
  initialEvents: ReusableEvent[]
  onReuse: (event: ReusableEvent, mode: 'link' | 'copy') => void
}

// Only rendered for a brand-new event (see ItineraryWizardEventSection.tsx),
// reusing content into an event that's already being edited doesn't have a
// coherent meaning.
export const EventReusePicker = ({
  currentRetreat,
  initialEvents,
  onReuse
}: EventReusePickerProps) => {
  const [filter, setFilter] = useState<EventReuseFilter>('this-retreat')
  const [events, setEvents] = useState<ReusableEvent[]>(initialEvents)
  const [isPending, startTransition] = useTransition()

  const handleFilterChange = (next: EventReuseFilter) => {
    setFilter(next)
    startTransition(async () => {
      const result = await getReusableEvents(next, currentRetreat.id)
      if (result.status === 'success') {
        setEvents(result.events)
      }
    })
  }

  return (
    <CardWrapper
      title={
        <span className="flex items-center gap-2">
          <Copy className="size-4" />
          Reuse an event
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant={filter === 'this-retreat' ? 'default' : 'outline'}
            onClick={() => handleFilterChange('this-retreat')}
          >
            This retreat only
          </Button>
          <Button
            type="button"
            size="sm"
            variant={filter === 'all-retreats' ? 'default' : 'outline'}
            onClick={() => handleFilterChange('all-retreats')}
          >
            All retreats
          </Button>
        </div>

        {isPending ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : events.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No events to reuse yet.
          </p>
        ) : (
          <div className="flex max-h-[70vh] flex-col gap-2 overflow-y-auto">
            {events.map((event) => (
              // Always stacked, never sm:flex-row: this card renders inside
              // a fixed lg:w-80 column now (ItineraryWizardEventSection.tsx),
              // not the full content width, sm: responds to the viewport,
              // not this column, so at any normal desktop width it used to
              // switch to a row layout that had nowhere near enough room,
              // wrapping the title character by character under the
              // buttons.
              <div key={event.id} className="flex flex-col gap-3 rounded-md border p-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {event.title} {event.isGroupEvent ? '(Group event)' : ''}
                  </p>
                  {filter === 'all-retreats' && (
                    <p className="text-sm text-muted-foreground">
                      {event.retreat.name} ({event.retreat.startDate} to{' '}
                      {event.retreat.endDate})
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onReuse(event, 'copy')}
                  >
                    Create a copy
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onReuse(event, 'link')}
                  >
                    Link event
                  </Button>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span
                        tabIndex={0}
                        className="inline-flex cursor-help text-muted-foreground"
                      >
                        <Info className="size-4" />
                      </span>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-64">
                      Link keeps this the same event everywhere it appears.
                      Create a copy makes an independent event you can edit
                      separately from the original.
                    </TooltipContent>
                  </Tooltip>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </CardWrapper>
  )
}
