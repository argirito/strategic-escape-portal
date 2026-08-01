import { useState } from 'react'
import { Calendar, CalendarPlus, MapPin, Plus, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Retreat } from '../types'
import { useCreateRetreatForm } from './hooks/useCreateRetreatForm'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { useRouter } from 'next/navigation'

type ItineraryWizardRetreatSectionProps = {
  retreats: Retreat[]
  // Takes the retreat directly rather than the parent reading it back from
  // its own state: the parent's "selected retreat" is resolved server-side
  // from the URL after this navigates there, it has no local state of its
  // own to stay in sync with.
  onAdvanceToEvent: (retreat: Retreat) => void
}

// Native <input type="date"> can report a partial value via
// event.target.value while the user is still typing (e.g. "2026-08-0"), not
// only "" or a complete date, depending on browser/timing. Rejecting
// anything that doesn't already have the full YYYY-MM-DD shape avoids ever
// constructing a Date from a fragment, on top of the isNaN guard below for
// a well-shaped but out-of-range value (e.g. "2026-02-30").
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

const addOneDay = (isoDate: string): string | undefined => {
  if (!ISO_DATE_PATTERN.test(isoDate)) return undefined

  const date = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) return undefined

  date.setDate(date.getDate() + 1)
  return date.toISOString().split('T')[0]
}

export const ItineraryWizardRetreatSection = ({
  retreats,
  onAdvanceToEvent
}: ItineraryWizardRetreatSectionProps) => {
  const router = useRouter()

  const [retreatFormState, retreatFormAction, isCreatingRetreat] =
    useCreateRetreatForm((retreat) => {
      router.refresh()
      onAdvanceToEvent(retreat)
    })

  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const endDateInvalid =
    startDate !== '' && endDate !== '' && endDate <= startDate

  return (
    <div className="flex flex-col gap-6">
      <CardWrapper
        title={
          <span className="flex items-center gap-2">
            <MapPin className="size-4" />
            Choose a retreat
          </span>
        }
        description={retreats.length === 0 ? 'No retreats yet.' : undefined}
      >
        {retreats.length > 0 && (
          <div className="flex flex-col gap-2">
            {retreats.map((retreat) => (
              <Button
                key={retreat.id}
                type="button"
                variant="outline"
                className="justify-start"
                onClick={() => onAdvanceToEvent(retreat)}
              >
                <Calendar className="size-4" />
                {retreat.name} ({retreat.startDate} to {retreat.endDate})
              </Button>
            ))}
          </div>
        )}
      </CardWrapper>

      <form action={retreatFormAction}>
        <CardWrapper
          title={
            <span className="flex items-center gap-2">
              <CalendarPlus className="size-4" />
              Or create a new retreat
            </span>
          }
          footer={
            <div className="flex flex-col gap-2 w-full">
              <Button
                type="submit"
                disabled={endDateInvalid || isCreatingRetreat}
              >
                <Plus className="size-4" />
                {isCreatingRetreat ? 'Creating...' : 'Create retreat'}
              </Button>
              {endDateInvalid && (
                <p
                  role="alert"
                  className="flex items-center gap-2 text-sm text-destructive"
                >
                  <TriangleAlert className="size-4" />
                  End date must be after start date.
                </p>
              )}
              {retreatFormState?.message && (
                <p
                  role="alert"
                  className="flex items-center gap-2 text-sm text-destructive"
                >
                  <TriangleAlert className="size-4" />
                  {retreatFormState.message}
                </p>
              )}
            </div>
          }
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="retreat-name">Name</Label>
              <Input id="retreat-name" name="name" type="text" required />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="retreat-start">Start date</Label>
              <Input
                id="retreat-start"
                name="startDate"
                type="date"
                required
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="retreat-end">End date</Label>
              <Input
                id="retreat-end"
                name="endDate"
                type="date"
                required
                min={addOneDay(startDate)}
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </div>
          </div>
        </CardWrapper>
      </form>
    </div>
  )
}
