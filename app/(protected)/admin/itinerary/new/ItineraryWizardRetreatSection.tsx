import { useState } from 'react'
import {
  Calendar,
  CalendarPlus,
  MapPin,
  Plus,
  TriangleAlert
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Retreat } from '../types'
import { useCreateRetreatForm } from './hooks/useCreateRetreatForm'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { useRouter } from 'next/navigation'

type ItineraryWizardRetreatSectionProps = {
  retreats: Retreat[]
  onSelectedRetreat: (retreat: Retreat | null) => void
  // Takes the retreat directly rather than reading it back from state:
  // onSelectedRetreat and onAdvanceToEvent both fire inside the same
  // synchronous handler below, so a parent reading its own "selected
  // retreat" state from closure here would still see the stale value from
  // before this click (React doesn't apply the update until the next
  // render).
  onAdvanceToEvent: (retreat: Retreat) => void
}

const addOneDay = (isoDate: string) => {
  const date = new Date(`${isoDate}T00:00:00`)
  date.setDate(date.getDate() + 1)
  return date.toISOString().split('T')[0]
}

export const ItineraryWizardRetreatSection = ({
  retreats,
  onSelectedRetreat,
  onAdvanceToEvent
}: ItineraryWizardRetreatSectionProps) => {
  const router = useRouter()

  const [retreatFormState, retreatFormAction, isCreatingRetreat] =
    useCreateRetreatForm((retreat) => {
      router.refresh()
      onSelectedRetreat(retreat)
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
                onClick={() => {
                  onSelectedRetreat(retreat)
                  onAdvanceToEvent(retreat)
                }}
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
                min={startDate ? addOneDay(startDate) : undefined}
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
