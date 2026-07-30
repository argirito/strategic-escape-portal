'use client'

import { useActionState, useState } from 'react'
import { inviteParticipant } from './actions'
import { Retreat } from '../itinerary/types'
import { EMAIL_REGEX } from '@/lib/email'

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

const InviteParticipantForm = ({ retreats }: { retreats: Retreat[] }) => {
  const [state, formAction, isPending] = useActionState(submitAction, null)
  const [email, setEmail] = useState('')
  const [retreatId, setRetreatId] = useState('')

  const canSubmit = EMAIL_REGEX.test(email) && retreatId.length > 0

  return (
    <main>
      <h1>Invite a participant</h1>
      <p>Enter the participant&apos;s email and the retreat they belong to.</p>
      <form action={formAction}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <label htmlFor="retreatId">Retreat</label>
        <select
          id="retreatId"
          name="retreatId"
          required
          value={retreatId}
          onChange={(event) => setRetreatId(event.target.value)}
        >
          <option value="" disabled>
            Select a retreat
          </option>
          {retreats.map((retreat) => (
            <option key={retreat.id} value={retreat.id}>
              {retreat.name} ({retreat.startDate} to {retreat.endDate})
            </option>
          ))}
        </select>

        <button type="submit" disabled={!canSubmit || isPending}>
          {isPending ? 'Sending...' : 'Send invitation'}
        </button>
      </form>
      {state?.message && <p role="status">{state.message}</p>}
    </main>
  )
}

export default InviteParticipantForm
