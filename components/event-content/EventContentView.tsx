import ReactMarkdown from 'react-markdown'

type EventContentViewProps = {
  description: string
}

// Shared, read-only Markdown body. The cover is a separate component
// (EventCoverBanner) on purpose: it needs to bleed edge-to-edge in its
// container (Dialog, see EventContentDialog.tsx), which means rendering it
// outside whatever padding wraps this component, not something this
// component could do for its caller from the inside.
export const EventContentView = ({ description }: EventContentViewProps) => {
  const hasContent = description.trim().length > 0
  if (!hasContent) return null

  return (
    <div className="prose prose-sm max-w-none prose-img:my-2 prose-img:max-h-72 prose-img:w-auto prose-img:rounded-md prose-img:object-contain">
      <ReactMarkdown>{description}</ReactMarkdown>
    </div>
  )
}
