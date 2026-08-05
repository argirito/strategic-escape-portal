'use server'

import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { db } from '@/db'
import { participantProfiles } from '@/db/schema'
import { auth } from '@/auth'
import { WAIVER_VERSION } from './waiverText'

export const getWaiverStatus = async (): Promise<{ accepted: boolean }> => {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId || session.user.role !== 'participant') {
    return { accepted: false }
  }

  const [profile] = await db
    .select({ waiverAcceptedAt: participantProfiles.waiverAcceptedAt })
    .from(participantProfiles)
    .where(eq(participantProfiles.userId, userId))
    .limit(1)

  return { accepted: Boolean(profile?.waiverAcceptedAt) }
}

// Every participant reaching this action already has a participant_profiles
// row (created alongside their users row at invite time, see
// admin/invite/actions.ts), so this is a plain update, no upsert needed.
// redirect() throws internally and ends the request here, the caller (a
// Client Component) never gets a return value to react to, unlike
// InviteParticipantModal's pattern elsewhere in this codebase: that modal
// stays open after success, this is meant to leave the page immediately.
export const acceptWaiver = async (): Promise<void> => {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId || session.user.role !== 'participant') {
    return
  }

  await db
    .update(participantProfiles)
    .set({
      waiverAcceptedAt: new Date(),
      waiverVersion: WAIVER_VERSION,
      updatedAt: new Date()
    })
    .where(eq(participantProfiles.userId, userId))

  redirect('/participant')
}
