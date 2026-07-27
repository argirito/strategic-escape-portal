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
    <main>
      <h1>Sign-in error</h1>
      <p>{message}</p>
      <a href="/login">Back to sign in</a>
    </main>
  )
}

export default AuthErrorPage
