import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card'

export const metadata: Metadata = {
  title: 'Confirm sign-in'
}

const parseUrl = (value: string): URL | null => {
  try {
    return new URL(value)
  } catch {
    return null
  }
}

type PageProps = {
  searchParams: Promise<{ callbackUrl?: string }>
}

const ConfirmPage = async ({ searchParams }: PageProps) => {
  const { callbackUrl } = await searchParams
  const parsed = callbackUrl ? parseUrl(callbackUrl) : null
  const requestHost = (await headers()).get('host')

  if (!parsed || parsed.host !== requestHost) {
    redirect('/auth/error?error=InvalidCallbackUrl')
  }

  return (
    <main className="flex flex-col min-h-screen items-center justify-center bg-brand-rose-300 px-4">
      <Image
        src="/logo/logo_blue.png"
        alt="The Strategic Escape"
        width={64}
        height={64}
        priority
        className="mb-6"
      />
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="font-heading text-2xl">
            Confirm sign-in
          </CardTitle>
          <CardDescription>
            For your security, click the button below to complete signing in.
            This confirms it was really you who clicked the link.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <a href={callbackUrl}>Confirm sign-in</a>
          </Button>
        </CardContent>
      </Card>
    </main>
  )
}

export default ConfirmPage
