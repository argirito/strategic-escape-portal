import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import Image from 'next/image'
import { LoginForm } from './LoginForm'

const LoginPage = () => {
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
