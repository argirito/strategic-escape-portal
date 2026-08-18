import { cn } from '@/lib/utils'

type EventCoverBannerProps = {
  imageUrl: string | null
  className?: string
}

// Deliberately separate from EventContentView: a Notion-style page cover
// bleeds edge-to-edge in its container, which means it has to be rendered
// outside whatever padding wraps the rest of the content (see
// EventContentDialog.tsx), not something a single "cover + body" component
// could do generically for every caller's own padding/rounding.
export const EventCoverBanner = ({
  imageUrl,
  className
}: EventCoverBannerProps) => {
  if (!imageUrl) return null

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageUrl}
      alt=""
      className={cn('h-40 w-full object-cover', className)}
    />
  )
}
