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
// instead, positioned against the dialog's own fixed box, as a sibling of
// the scrollable wrapper below (not inside it), so it stays pinned in place
// while the cover/content scroll underneath it.
//
// Mobile is edge-to-edge full screen (DialogContent's own fixed/centered/
// max-width base classes all get cancelled below sm:), desktop is a
// centered card. The sm:max-w-4xl here has to be repeated with the same
// "sm:" prefix as the base DialogContent's own sm:max-w-sm: twMerge only
// dedupes classes within the same variant, an unprefixed max-w-4xl doesn't
// touch a sm:-prefixed rule, so the base class was winning the cascade at
// every desktop width and the dialog stayed stuck at 24rem regardless of
// what unprefixed max-w-* was passed in.
//
// DialogContent's base display is switched from grid to flex here: on
// mobile the box has a definite height (from inset-0), so the grid's
// implicit auto row still ends up bounded by it, but on desktop the box
// only has a max-height (sm:max-h-[85vh]), and an auto grid row sizes to
// fit its content regardless of a max-height cap on the container, growing
// past it with the overflow just clipped instead of scrolling. flex-1 +
// min-h-0 on the scrollable child is the reliable way to make it shrink to
// the remaining space and scroll internally in both cases.
export const EventContentDialog = ({
  event,
  onOpenChange
}: EventContentDialogProps) => {
  return (
    <Dialog open={event !== null} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="inset-0 flex max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none p-0 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[85vh] sm:max-w-4xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl"
      >
        {event && (
          <>
            <DialogClose asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Close"
                className="absolute top-2 right-2 z-10 bg-background/80 backdrop-blur-sm hover:bg-background"
              >
                <XIcon className="size-4" />
              </Button>
            </DialogClose>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <EventCoverBanner
                imageUrl={event.imageUrl}
                className="sm:rounded-t-xl"
              />
              <div className="flex flex-col gap-4 p-4">
                <DialogHeader>
                  <DialogTitle>{event.title}</DialogTitle>
                </DialogHeader>
                <EventContentView description={event.description} />
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
