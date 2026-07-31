'use client'

import { useActionState, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Mail, TriangleAlert } from 'lucide-react'
import { inviteParticipant } from './actions'
import { Retreat } from '../itinerary/types'
import { EMAIL_REGEX } from '@/lib/email'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'

type FormState = { status: 'success' | 'error'; message: string } | null

const submitAction = async (
  _prevState: FormState,
  formData: FormData
): Promise<FormState> => {
  const email = formData.get('email')
  const retreatId = formData.get('retreatId')

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email)) {
    return { status: 'error', message: 'Please enter a valid email address.' }
  }
  if (typeof retreatId !== 'string' || retreatId.length === 0) {
    return { status: 'error', message: 'Please select a retreat.' }
  }

  return inviteParticipant(email, retreatId)
}

const InviteParticipantForm = ({
  retreats,
  initialRetreatId
}: {
  retreats: Retreat[]
  initialRetreatId?: string
}) => {
  const [state, formAction, isPending] = useActionState(submitAction, null)
  const [email, setEmail] = useState('')
  const [retreatId, setRetreatId] = useState(initialRetreatId ?? '')

  const canSubmit = EMAIL_REGEX.test(email) && retreatId.length > 0

  return (
    <main className="min-h-screen bg-brand-rose-300 px-4 py-12">
      <div className="mx-auto flex max-w-xl flex-col gap-8">
        <div className="flex items-center justify-between">
          <h1 className="font-heading text-3xl text-foreground">
            Invite a participant
          </h1>
          <Button asChild variant="outline">
            <Link href="/admin">
              <ArrowLeft className="size-4" />
              Back
            </Link>
          </Button>
        </div>

        <form action={formAction}>
          <CardWrapper
            title={
              <span className="flex items-center gap-2">
                <Mail className="size-4" />
                Invite a participant
              </span>
            }
            description="Enter the participant's email and the retreat they belong to."
            footer={
              <div className="flex w-full flex-col gap-2">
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
              </div>
            }
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="retreatId">Retreat</Label>
                <Select value={retreatId} onValueChange={setRetreatId}>
                  <SelectTrigger id="retreatId" className="w-full">
                    <SelectValue placeholder="Select a retreat" />
                  </SelectTrigger>
                  <SelectContent>
                    {retreats.map((retreat) => (
                      <SelectItem key={retreat.id} value={retreat.id}>
                        {retreat.name} ({retreat.startDate} to{' '}
                        {retreat.endDate})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {/* Radix Select isn't a native form control, this keeps
                    formData.get('retreatId') working unchanged. */}
                <input type="hidden" name="retreatId" value={retreatId} />
              </div>
            </div>
          </CardWrapper>
        </form>
      </div>
    </main>
  )
}

export default InviteParticipantForm
