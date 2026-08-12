'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EventContentView } from './EventContentView'

export type EventContentDialogEvent = {
  title: string
  description: string
  imageUrl: string | null
}

type EventContentDialogProps = {
  event: EventContentDialogEvent | null
  onOpenChange: (open: boolean) => void
}

// Thin Dialog wrapper around EventContentView, used from
// ItineraryPreviewCard.tsx (requirements 17-18: both wizard entry points
// share this one component, there's no separate admin view outside the
// wizard to integrate against, see the plan's resolved ambiguity).
export const EventContentDialog = ({
  event,
  onOpenChange
}: EventContentDialogProps) => {
  return (
    <Dialog open={event !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{event?.title}</DialogTitle>
        </DialogHeader>
        {event && (
          <EventContentView
            description={event.description}
            imageUrl={event.imageUrl}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
