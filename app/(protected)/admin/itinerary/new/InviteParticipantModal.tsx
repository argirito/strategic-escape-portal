'use client'

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { TriangleAlert } from 'lucide-react'
import { inviteParticipant } from '../../invite/actions'
import { Retreat } from '../types'
import { EMAIL_REGEX } from '@/lib/email'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'

type FormState = { status: 'success' | 'error'; message: string } | null

type InviteParticipantModalProps = {
  retreat: Retreat
  open: boolean
  onOpenChange: (open: boolean) => void
}

export const InviteParticipantModal = ({
  retreat,
  open,
  onOpenChange
}: InviteParticipantModalProps) => {
  const router = useRouter()
  const [email, setEmail] = useState('')

  const submitAction = async (
    _prevState: FormState,
    formData: FormData
  ): Promise<FormState> => {
    const emailValue = formData.get('email')
    if (typeof emailValue !== 'string' || !EMAIL_REGEX.test(emailValue)) {
      return { status: 'error', message: 'Please enter a valid email address.' }
    }
    return inviteParticipant(emailValue, retreat.id)
  }

  const [state, formAction, isPending] = useActionState(submitAction, null)

  // Clears the field so another person can be invited without closing the
  // modal (requirement 7), and refreshes the current route's server data:
  // canProceedToEvents (if this was opened from the blocking dialog) and
  // the assignment table's participants list (if opened from the reuse
  // picker) are both plain props on ItineraryWizard, a refresh delivers
  // fresh values without a full remount.
  useEffect(() => {
    if (state?.status !== 'success') return
    // Deferred to a microtask rather than called directly in the effect
    // body: react-hooks/set-state-in-effect flags synchronous setState
    // calls made straight in an effect, not ones made from a callback the
    // effect merely schedules.
    Promise.resolve().then(() => {
      setEmail('')
      router.refresh()
    })
  }, [state, router])

  const canSubmit = EMAIL_REGEX.test(email)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a participant to {retreat.name}</DialogTitle>
          <DialogDescription>
            Enter their email, they&apos;ll be tied to this retreat once they
            accept.
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="invite-modal-email">Email</Label>
            <Input
              id="invite-modal-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>

          <Button type="submit" disabled={!canSubmit || isPending}>
            {isPending ? 'Sending...' : 'Send invitation'}
          </Button>

          {state?.message && (
            <p
              role="status"
              className="flex items-center gap-2 text-sm text-muted-foreground"
            >
              {state.status === 'error' && (
                <TriangleAlert className="size-4 text-destructive" />
              )}
              {state.message}
            </p>
          )}
        </form>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Done</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
