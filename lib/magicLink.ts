import { createHash, randomBytes } from 'crypto'
import { db } from '@/db'
import { verificationTokens } from '@/db/schema'

// Matches auth.ts's Resend provider maxAge (60 * 60 * 24), the token this
// creates must expire on the same schedule as a normal sign-in link.
const MAGIC_LINK_MAX_AGE_SECONDS = 60 * 60 * 24

// Reproduces Auth.js's own magic-link token scheme (traced in
// node_modules/@auth/core/lib/actions/signin/send-token.js, this is not
// part of the package's public API): a random hex token, stored hashed as
// SHA256(token + AUTH_SECRET), the raw token embedded in the callback URL.
// Needed because Auth.js's signIn('resend', ...) always sends its own fixed
// email copy (see auth.ts's sendVerificationRequest), there's no supported
// way to send a magic link with different content through it, see
// EmailProviderSendVerificationRequestParams in
// @auth/core/providers/email.d.ts, it carries no custom data through. This
// depends on Auth.js's current (undocumented) hashing scheme staying
// stable, it is not proofed against that beyond this comment, if it ever
// changes, links built here would silently stop authenticating.
export const createMagicLinkUrl = async (
  email: string,
  origin: string
): Promise<string> => {
  const secret = process.env.AUTH_SECRET
  if (!secret) {
    throw new Error('Missing AUTH_SECRET environment variable.')
  }

  const token = randomBytes(32).toString('hex')
  const hashedToken = createHash('sha256')
    .update(`${token}${secret}`)
    .digest('hex')
  const expires = new Date(Date.now() + MAGIC_LINK_MAX_AGE_SECONDS * 1000)

  await db.insert(verificationTokens).values({
    identifier: email,
    token: hashedToken,
    expires
  })

  const callbackUrl = new URL('/post-login', origin)
  const magicLinkUrl = new URL('/api/auth/callback/resend', origin)
  magicLinkUrl.searchParams.set('callbackUrl', callbackUrl.toString())
  magicLinkUrl.searchParams.set('token', token)
  magicLinkUrl.searchParams.set('email', email)

  // Same anti-prescan protection as the existing invite/login flow (see
  // auth.ts's sendVerificationRequest): link to the confirm page, not the
  // raw callback URL directly, an automated email scanner pre-visiting the
  // raw link would burn the single-use token before the human clicks it.
  const confirmUrl = new URL('/verify-request/confirm', origin)
  confirmUrl.searchParams.set('callbackUrl', magicLinkUrl.toString())

  return confirmUrl.toString()
}
