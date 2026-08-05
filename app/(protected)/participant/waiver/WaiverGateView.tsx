'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { FileText } from 'lucide-react'
import { toast } from 'sonner'
import { acceptWaiver } from './actions'
import { WAIVER_TEXT } from './waiverText'
import { Button } from '@/components/ui/button'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog'

export const WaiverGateView = () => {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  const handleAccept = () => {
    startTransition(async () => {
      const result = await acceptWaiver()

      if (result.status === 'error') {
        toast.error(result.message)
        return
      }

      setOpen(false)
      router.push('/participant')
    })
  }

  return (
    <CardWrapper
      title={
        <span className="flex items-center gap-2">
          <FileText className="size-4" />
          Liability waiver
        </span>
      }
      description="Please read and accept the waiver below before continuing to your itinerary."
    >
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button type="button">Read the waiver</Button>
        </DialogTrigger>
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Liability Waiver and Release</DialogTitle>
            <DialogDescription>
              Read the full waiver below before accepting.
            </DialogDescription>
          </DialogHeader>

          <div className="whitespace-pre-line text-sm text-foreground">
            {WAIVER_TEXT}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Close without accepting</Button>
            </DialogClose>
            <Button onClick={handleAccept} disabled={isPending}>
              {isPending ? 'Accepting...' : 'Accept'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </CardWrapper>
  )
}
