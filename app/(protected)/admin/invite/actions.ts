'use server'

import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { db } from '@/db'
import { participantProfiles, retreats, users } from '@/db/schema'
import { auth, signIn } from '@/auth'
import { EMAIL_REGEX } from '@/lib/email'
import { createMagicLinkUrl } from '@/lib/magicLink'

type InviteState = {
  status: 'success' | 'error'
  message: string
}

// TBC with the business owners, 14 is a placeholder until the real number
// is confirmed. Not exported: 'use server' files may only export async
// functions, reassignParticipant (below) reuses this in-module instead.
const ACCESS_EXPIRY_DAYS = 14

// access_expires_at is a calendar-date-driven cutoff, not tied to the
// participant's own timezone, anchored the same UTC-explicit way as the
// rest of this feature's date arithmetic (see getDaysInRange in
// ItineraryPreviewCard.tsx), rather than the implicit-local addOneDay
// helper elsewhere in the itinerary code.
const computeAccessExpiresAt = (retreatEndDate: string) => {
  const accessExpiresAt = new Date(`${retreatEndDate}T00:00:00Z`)
  accessExpiresAt.setUTCDate(accessExpiresAt.getUTCDate() + ACCESS_EXPIRY_DAYS)
  return accessExpiresAt
}

// Same host-derivation approach as app/verify-request/confirm/page.tsx,
// respects trustHost: true (already set in auth.ts) for reverse-proxied
// deploys via x-forwarded-proto, no separate NEXT_PUBLIC_APP_URL env var to
// keep in sync per environment.
const resolveOrigin = async () => {
  const headerList = await headers()
  const host = headerList.get('host')
  const protocol =
    headerList.get('x-forwarded-proto') ??
    (process.env.NODE_ENV === 'production' ? 'https' : 'http')
  return `${protocol}://${host}`
}

export const inviteParticipant = async (
  email: string,
  retreatId: string
): Promise<InviteState> => {
  const session = await auth()

  // Defense in depth: this page already sits under AdminLayout, but the
  // action itself must not trust the page alone (same reasoning as
  // proxy.ts + AdminLayout in Feature 2).
  if (!session?.user || session.user.role !== 'admin') {
    return { status: 'error', message: 'Not authorized.' }
  }

  const trimmedEmail = email.trim().toLowerCase()

  if (!EMAIL_REGEX.test(trimmedEmail)) {
    return { status: 'error', message: 'Please enter a valid email address.' }
  }

  const [retreat] = await db
    .select({ endDate: retreats.endDate })
    .from(retreats)
    .where(eq(retreats.id, retreatId))
    .limit(1)

  if (!retreat) {
    return { status: 'error', message: 'Please select a retreat.' }
  }

  const [existing] = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.email, trimmedEmail))
    .limit(1)

  if (existing?.role === 'admin') {
    return {
      status: 'error',
      message:
        "This email belongs to an admin account and can't be invited as a participant."
    }
  }

  if (!existing) {
    const [newUser] = await db
      .insert(users)
      .values({ email: trimmedEmail, role: 'participant' })
      .returning({ id: users.id })

    await db.insert(participantProfiles).values({
      userId: newUser.id,
      retreatId,
      accessExpiresAt: computeAccessExpiresAt(retreat.endDate)
    })
  }
  // Resending to an existing participant never touches their retreatId or
  // accessExpiresAt, that's what reassignParticipant (below) is for,
  // triggered explicitly from the itinerary wizard's reuse picker, not as a
  // side effect of re-sending an invite.

  // Same mechanism as app/login/actions.ts. On an unknown email this would
  // be a no-op via the signIn callback in auth.ts, but that can't happen
  // here: the row above is inserted (or already existed as a participant)
  // before this call.
  const result = await signIn('resend', {
    email: trimmedEmail,
    redirect: false,
    redirectTo: '/post-login'
  })

  if (typeof result === 'string' && result.includes('/auth/error')) {
    return {
      status: 'error',
      message: 'Could not send the invitation email. Please try again.'
    }
  }

  return { status: 'success', message: 'Invitation sent.' }
}

// Attaches an existing participant to a retreat (Feature 3.1's "reuse
// picker"), as opposed to inviteParticipant's brand-new-participant path.
// Sets retreatId/accessExpiresAt exactly like a fresh invite does, upserts
// rather than a plain update since a participant isn't guaranteed to already
// have a participant_profiles row (participants_events assignments from
// their prior retreat are left untouched, on purpose, they're that
// retreat's history, see requirement 9).
export const reassignParticipant = async (
  userId: string,
  retreatId: string
): Promise<InviteState> => {
  const session = await auth()
  if (!session?.user || session.user.role !== 'admin') {
    return { status: 'error', message: 'Not authorized.' }
  }

  const [retreat] = await db
    .select({
      name: retreats.name,
      startDate: retreats.startDate,
      endDate: retreats.endDate
    })
    .from(retreats)
    .where(eq(retreats.id, retreatId))
    .limit(1)

  if (!retreat) {
    return { status: 'error', message: 'Please select a retreat.' }
  }

  const [participant] = await db
    .select({ id: users.id, role: users.role, email: users.email, name: users.name })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)

  if (participant?.role !== 'participant') {
    return { status: 'error', message: 'Participant not found.' }
  }

  await db
    .insert(participantProfiles)
    .values({
      userId,
      retreatId,
      accessExpiresAt: computeAccessExpiresAt(retreat.endDate)
    })
    .onConflictDoUpdate({
      target: participantProfiles.userId,
      set: {
        retreatId,
        accessExpiresAt: computeAccessExpiresAt(retreat.endDate),
        updatedAt: new Date()
      }
    })

  try {
    const origin = await resolveOrigin()
    const magicLinkUrl = await createMagicLinkUrl(participant.email, origin)
    const displayName = participant.name ?? participant.email

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.AUTH_RESEND_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.AUTH_RESEND_FROM,
        to: participant.email,
        subject: 'Time for another adventure together',
        html: `<p>Hi ${displayName},</p><p>Time for another adventure together. You've been added to ${retreat.name}, happening ${retreat.startDate} to ${retreat.endDate}.</p><p><a href="${magicLinkUrl}">Click below to access your itinerary</a></p><p>See you there.</p>`,
        text: `Hi ${displayName},\n\nTime for another adventure together. You've been added to ${retreat.name}, happening ${retreat.startDate} to ${retreat.endDate}.\n\nClick below to access your itinerary:\n${magicLinkUrl}\n\nSee you there.`
      })
    })

    if (!res.ok) {
      throw new Error(`Resend error: ${await res.text()}`)
    }
  } catch {
    // The retreat assignment above already succeeded and is not rolled
    // back, only the notification failed, the admin needs to know that
    // distinction rather than a generic error implying nothing happened.
    return {
      status: 'error',
      message:
        'The participant was added to the retreat, but the notification email could not be sent.'
    }
  }

  return { status: 'success', message: 'Participant added to the retreat.' }
}
