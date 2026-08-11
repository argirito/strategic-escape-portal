'use client'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { ReusableEvent } from '../types'

type EventReuseConfirmDialogProps = {
  event: ReusableEvent | null
  onOpenChange: (open: boolean) => void
  onConfirm: (mode: 'link' | 'copy') => void
}

export const EventReuseConfirmDialog = ({
  event,
  onOpenChange,
  onConfirm
}: EventReuseConfirmDialogProps) => {
  return (
    <Dialog open={event !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reuse &quot;{event?.title}&quot;</DialogTitle>
          <DialogDescription>
            Link it as-is (it stays the same event everywhere it appears), or
            create an independent copy you can edit separately from the
            original.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onConfirm('copy')}>
            Create a copy
          </Button>
          <Button type="button" onClick={() => onConfirm('link')}>
            Link event
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
