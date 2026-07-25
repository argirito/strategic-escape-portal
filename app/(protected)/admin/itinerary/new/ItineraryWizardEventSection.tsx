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
  successMessage,
  setSuccessMessage,
  onEventCreated
}: ItineraryWizardEventSectionProps) => {
  const [eventFormState, eventFormAction, isCreatingEvent] = useCreateEvent({
    selectedRetreat,
    onMessage: setSuccessMessage,
    onSuccess: onEventCreated
  })

  return (
    <section>
      <p>Retreat: {selectedRetreat.name}</p>
      {successMessage && <p role="status">{successMessage}</p>}
      <form action={eventFormAction}>
        <label htmlFor="title">Title</label>
        <input
          id="title"
          name="title"
          type="text"
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />

        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          name="description"
          required
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />

        <label htmlFor="imageUrl">Image URL (optional)</label>
        <input
          id="imageUrl"
          name="imageUrl"
          type="text"
          value={imageUrl}
          onChange={(event) => setImageUrl(event.target.value)}
        />

        <button
          type="submit"
          disabled={!title.trim() || !description.trim() || isCreatingEvent}
        >
          {isCreatingEvent ? 'Saving...' : 'Next'}
        </button>
        {eventFormState?.message && (
          <p role="alert">{eventFormState.message}</p>
        )}
      </form>
    </section>
  )
}
