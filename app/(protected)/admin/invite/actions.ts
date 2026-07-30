'use server'

import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { participantProfiles, retreats, users } from '@/db/schema'
import { auth, signIn } from '@/auth'
import { EMAIL_REGEX } from '@/lib/email'

type InviteState = {
  status: 'success' | 'error'
  message: string
}

// TBC with the business owners, 14 is a placeholder until the real number
// is confirmed.
const ACCESS_EXPIRY_DAYS = 14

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

    // access_expires_at is a calendar-date-driven cutoff, not tied to the
    // participant's own timezone, anchored the same UTC-explicit way as the
    // rest of this feature's date arithmetic (see getDaysInRange in
    // ItineraryPreviewCard.tsx), rather than the implicit-local addOneDay
    // helper elsewhere in the itinerary code.
    const accessExpiresAt = new Date(`${retreat.endDate}T00:00:00Z`)
    accessExpiresAt.setUTCDate(accessExpiresAt.getUTCDate() + ACCESS_EXPIRY_DAYS)

    await db.insert(participantProfiles).values({
      userId: newUser.id,
      retreatId,
      accessExpiresAt
    })
  }
  // Resending to an existing participant never touches their retreatId or
  // accessExpiresAt, reassignment isn't supported here (a separate future
  // spec, see the plan for this feature).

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
