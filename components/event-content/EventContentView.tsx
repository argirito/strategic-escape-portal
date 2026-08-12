import ReactMarkdown from 'react-markdown'

type EventContentViewProps = {
  description: string
  imageUrl: string | null
}

// Shared, read-only. Used from the admin Dialog (ItineraryPreviewCard, both
// the /events/new and /events/[eventId]/edit entry points, same component)
// and the participant's always-expanded itinerary card. Title isn't
// rendered here on purpose, each caller already shows it its own way
// (DialogTitle for admin, a plain heading for the participant card).
export const EventContentView = ({
  description,
  imageUrl
}: EventContentViewProps) => {
  const hasContent = description.trim().length > 0

  return (
    <div className="flex flex-col gap-4">
      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt=""
          className="h-48 w-full rounded-md object-cover"
        />
      )}
      {hasContent && (
        <div className="prose prose-sm max-w-none">
          <ReactMarkdown>{description}</ReactMarkdown>
        </div>
      )}
    </div>
  )
}
