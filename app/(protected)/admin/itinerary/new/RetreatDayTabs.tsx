'use client'

import { Button } from '@/components/ui/button'
import { Retreat } from '../types'

// UTC-anchored on purpose, unlike the existing addOneDay helper in
// ItineraryWizardRetreatSection.tsx, so day arithmetic can't shift by one
// depending on the server's local timezone.
export const getDaysInRange = (
  startDate: string,
  endDate: string
): string[] => {
  const days: string[] = []
  let current = new Date(`${startDate}T00:00:00Z`)
  const end = new Date(`${endDate}T00:00:00Z`)

  while (current <= end) {
    days.push(current.toISOString().slice(0, 10))
    current = new Date(current.getTime() + 24 * 60 * 60 * 1000)
  }

  return days
}

type RetreatDayTabsProps = {
  retreat: Retreat
  selectedDay: string
  onSelectDay: (day: string) => void
}

// Shared between the admin ItineraryPreviewCard and the participant's
// read-only itinerary view, the two need genuinely different data shapes
// and list rendering (see ItineraryPreviewCard.tsx and
// participant/ParticipantItineraryCard.tsx), this is the one piece that's
// pixel-for-pixel identical between them.
export const RetreatDayTabs = ({
  retreat,
  selectedDay,
  onSelectDay
}: RetreatDayTabsProps) => {
  const days = getDaysInRange(retreat.startDate, retreat.endDate)

  return (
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
  )
}
