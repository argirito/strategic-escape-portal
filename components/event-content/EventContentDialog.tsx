'use client'

import { XIcon } from 'lucide-react'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { EventContentView } from './EventContentView'
import { EventCoverBanner } from './EventCoverBanner'

export type EventContentDialogEvent = {
  title: string
  description: string
  imageUrl: string | null
}

type EventContentDialogProps = {
  event: EventContentDialogEvent | null
  onOpenChange: (open: boolean) => void
}

// Thin Dialog wrapper, used from ItineraryPreviewCard.tsx (admin, both
// wizard entry points share this one component, requirements 17-18) and
// ParticipantItineraryCard.tsx (the participant's own read-only view,
// clicking an event opens this the same way admin's does; the built-in
// close button doubles as "go back").
//
// showCloseButton is off on DialogContent itself: the default close button
// sits inside the default p-4 padding, which this dialog doesn't have
// (p-0, so the cover can bleed edge-to-edge like a Notion page cover). A
// custom close button is rendered as a direct child of DialogContent
// instead, positioned against the dialog's own fixed box (not a local
// wrapper), so it lands correctly whether or not a cover renders above it.
export const EventContentDialog = ({
  event,
  onOpenChange
}: EventContentDialogProps) => {
  return (
    <Dialog open={event !== null} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[85vh] max-w-4xl gap-0 overflow-y-auto p-0"
      >
        {event && (
          <>
            <EventCoverBanner imageUrl={event.imageUrl} className="rounded-t-xl" />
            <DialogClose asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Close"
                className="absolute top-2 right-2 bg-background/80 backdrop-blur-sm hover:bg-background"
              >
                <XIcon className="size-4" />
              </Button>
            </DialogClose>
            <div className="flex flex-col gap-4 p-4">
              <DialogHeader>
                <DialogTitle>{event.title}</DialogTitle>
              </DialogHeader>
              <EventContentView description={event.description} />
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
