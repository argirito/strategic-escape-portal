'use client'

import { useActionState } from 'react'
import { requestMagicLink } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type FormState = { message: string } | null

const submitAction = async (
  _prevState: FormState,
  formData: FormData
): Promise<FormState> => {
  const email = formData.get('email')
  if (typeof email !== 'string' || email.length === 0) {
    return { message: 'Please enter a valid email address.' }
  }
  return requestMagicLink(email)
}

export const LoginForm = () => {
  const [state, formAction, isPending] = useActionState(submitAction, null)

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
        />
      </div>
      <Button type="submit" disabled={isPending} className="w-full">
        {isPending ? 'Sending...' : 'Send sign-in link'}
      </Button>
      {state?.message && (
        <p
          role="status"
          className="text-center text-sm text-muted-foreground"
        >
          {state.message}
        </p>
      )}
    </form>
  )
}
