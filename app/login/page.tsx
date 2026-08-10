import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import Image from 'next/image'
import { LoginForm } from './LoginForm'

export const metadata: Metadata = {
  title: 'Sign in'
}

// Independent of proxy.ts: re-checks the session on every request to this
// route so a bypassed proxy (see proxy.ts's own comment) still can't leave
// an already-signed-in visitor stuck on the login form.
const LoginPage = async () => {
  const session = await auth()

  if (session?.user) {
    if (session.user.role !== 'admin') {
      redirect('/participant')
    }
    redirect('/admin')
  }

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
          <LoginForm />
        </CardContent>
      </Card>
    </main>
  )
}

export default LoginPage
