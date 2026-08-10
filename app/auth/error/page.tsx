import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'

export const metadata: Metadata = {
  title: 'Sign-in error'
}

const ERROR_MESSAGES: Record<string, string> = {
  Verification:
    'This sign-in link is invalid, expired, or has already been used. Request a new one from the sign-in page.',
  AccessDenied:
    'This email is not registered for the portal. Contact an admin for access.',
  AccessExpired:
    'Your access to this portal has ended. Contact an admin if you believe this is a mistake.',
  Configuration:
    'Something went wrong on our end. Please try again in a moment.',
  InvalidCallbackUrl:
    'This sign-in link is invalid or incomplete. Request a new one from the sign-in page.'
}

const DEFAULT_MESSAGE = 'Something went wrong. Please try again.'

type PageProps = {
  searchParams: Promise<{ error?: string }>
}

const AuthErrorPage = async ({ searchParams }: PageProps) => {
  const { error } = await searchParams
  const message = (error && ERROR_MESSAGES[error]) ?? DEFAULT_MESSAGE

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-brand-rose-300 px-4">
      <Image
        src="/logo/logo_blue.png"
        alt="The Strategic Escape"
        width={64}
        height={64}
        priority
        className="mb-6"
      />
      <CardWrapper
        title="Sign-in error"
        description={message}
        className="w-full max-w-sm bg-white"
      >
        <Button asChild className="w-full">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </CardWrapper>
    </main>
  )
}

export default AuthErrorPage
