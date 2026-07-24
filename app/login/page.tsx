'use client'

import { useActionState } from 'react'
import { requestMagicLink } from './actions'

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

const LoginPage = () => {
  const [state, formAction, isPending] = useActionState(submitAction, null)

  return (
    <main>
      <h1>Sign in</h1>
      <p>
        Enter your email and we will send you a sign-in link. No password
        needed.
      </p>
      <form action={formAction}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
        />
        <button type="submit" disabled={isPending}>
          {isPending ? 'Sending...' : 'Send sign-in link'}
        </button>
      </form>
      {state?.message && <p role="status">{state.message}</p>}
    </main>
  )
}

export default LoginPage
