import { CalendarDays, ImageIcon, TriangleAlert } from 'lucide-react'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ReusableEvent, Retreat } from '../types'
import { useCreateEvent } from './hooks/useCreateEvent'
import { EventReusePicker } from './EventReusePicker'
import { EventContentEditor } from '@/components/event-content/EventContentEditor'
import { EventCoverUpload } from '@/components/event-content/EventCoverUpload'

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
  initialReusableEvents: ReusableEvent[]
  onReuse: (event: ReusableEvent, mode: 'link' | 'copy') => void
  copySourceTitle: string | null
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
  onEventCreated,
  initialReusableEvents,
  onReuse,
  copySourceTitle
}: ItineraryWizardEventSectionProps) => {
  const [eventFormState, eventFormAction, isCreatingEvent] = useCreateEvent({
    selectedRetreat,
    eventId,
    onMessage: setSuccessMessage,
    onSuccess: onEventCreated
  })

  const isUnchangedCopyTitle =
    copySourceTitle !== null && title.trim() === copySourceTitle.trim()

  // An empty Tiptap document doesn't serialize to '' via tiptap-markdown
  // (single blank paragraph nodes can round-trip to a lone newline or
  // similar whitespace-only string depending on state), so this can't just
  // check description === '' the way the old plain Textarea's value could.
  const hasContent = description.trim().length > 0

  return (
    // order puts the form first on mobile (an admin who already knows they
    // want a blank event shouldn't have to scroll past every reusable one
    // to reach it) and the picker first on desktop, where they sit side by
    // side instead of stacked, so a long reusable-events list no longer
    // pushes the form down at all.
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      {eventId === null && (
        <div className="order-2 lg:order-1 lg:w-80 lg:shrink-0">
          <EventReusePicker
            currentRetreat={selectedRetreat}
            initialEvents={initialReusableEvents}
            onReuse={onReuse}
          />
        </div>
      )}

      <form
        action={eventFormAction}
        className="order-1 min-w-0 flex-1 lg:order-2"
      >
        <CardWrapper
          title={
            <span className="flex items-center gap-2">
              <CalendarDays className="size-4" />
              Event details
            </span>
          }
          footer={
            <div className="flex flex-col gap-2 w-full">
              <Button
                type="submit"
                disabled={
                  !title.trim() ||
                  !hasContent ||
                  isUnchangedCopyTitle ||
                  isCreatingEvent
                }
              >
                {isCreatingEvent ? 'Saving...' : 'Next'}
              </Button>
              {isUnchangedCopyTitle && (
                <p
                  role="alert"
                  className="flex items-center gap-2 text-sm text-destructive"
                >
                  <TriangleAlert className="size-4" />
                  Give the copy a different title from the original.
                </p>
              )}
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
              <Label htmlFor="description-editor">Description</Label>
              <EventContentEditor value={description} onChange={setDescription} />
              {/* Mirrors the editor's Markdown output into the form's own
                  FormData submission, useCreateEvent/createEvent keep reading
                  title/description/imageUrl as plain strings, unchanged. */}
              <input type="hidden" name="description" value={description} />
            </div>

            <div className="flex flex-col gap-2">
              <Label className="flex items-center gap-2">
                <ImageIcon className="size-4" />
                Event cover (optional)
              </Label>
              <EventCoverUpload value={imageUrl} onChange={setImageUrl} />
              <input type="hidden" name="imageUrl" value={imageUrl} />
            </div>
          </div>
        </CardWrapper>
      </form>
    </div>
  )
}
