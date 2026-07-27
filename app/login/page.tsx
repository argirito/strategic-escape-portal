'use client'

import { useActionState } from 'react'
import { requestMagicLink } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import Image from 'next/image'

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
    <main className="flex flex-col min-h-screen items-center justify-center bg-brand-rose-300 px-4">
      <Image
        src="/logo/title_logo_blue.png"
        alt="The Strategic Escape"
        width={300}
        height={300}
        className="mb-6"
        priority
      />
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="font-heading text-2xl">Sign in</CardTitle>
          <CardDescription>
            Enter your email and we will send you a sign-in link. No password
            needed.
          </CardDescription>
        </CardHeader>
        <CardContent>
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
        </CardContent>
      </Card>
    </main>
  )
}

export default LoginPage
