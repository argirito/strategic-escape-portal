import { CalendarDays, ImageIcon, TriangleAlert } from 'lucide-react'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Retreat } from '../types'
import { useCreateEvent } from './hooks/useCreateEvent'

type ItineraryWizardEventSectionProps = {
  title: string
  setTitle: (title: string) => void
  description: string
  setDescription: (title: string) => void
  imageUrl: string
  setImageUrl: (title: string) => void
  selectedRetreat: Retreat
  eventId: string | null
  successMessage: string | null
  onEventCreated: (eventId: string) => void
  setSuccessMessage: (message: string | null) => void
}

export const ItineraryWizardEventSection = ({
  title,
  setTitle,
  description,
  setDescription,
  imageUrl,
  setImageUrl,
  selectedRetreat,
  eventId,
  successMessage,
  setSuccessMessage,
  onEventCreated
}: ItineraryWizardEventSectionProps) => {
  const [eventFormState, eventFormAction, isCreatingEvent] = useCreateEvent({
    selectedRetreat,
    eventId,
    onMessage: setSuccessMessage,
    onSuccess: onEventCreated
  })

  return (
    <form action={eventFormAction}>
      <CardWrapper
        title={
          <span className="flex items-center gap-2">
            <CalendarDays className="size-4" />
            Event details
          </span>
        }
        // description={`Retreat: ${selectedRetreat.name} (${selectedRetreat.startDate} to ${selectedRetreat.endDate})`}
        footer={
          <div className="flex flex-col gap-2 w-full">
            <Button
              type="submit"
              disabled={!title.trim() || !description.trim() || isCreatingEvent}
            >
              {isCreatingEvent ? 'Saving...' : 'Next'}
            </Button>
            {eventFormState?.message && (
              <p
                role="alert"
                className="flex items-center gap-2 text-sm text-destructive"
              >
                <TriangleAlert className="size-4" />
                {eventFormState.message}
              </p>
            )}
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          {successMessage && (
            <p role="status" className="text-sm text-muted-foreground">
              {successMessage}
            </p>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              name="title"
              type="text"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              required
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="imageUrl" className="flex items-center gap-2">
              <ImageIcon className="size-4" />
              Image URL (optional)
            </Label>
            <Input
              id="imageUrl"
              name="imageUrl"
              type="text"
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
            />
          </div>
        </div>
      </CardWrapper>
    </form>
  )
}
