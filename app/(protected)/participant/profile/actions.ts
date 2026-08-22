'use server'

import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { participantProfiles } from '@/db/schema'
import { auth } from '@/auth'
import { getIntakeAnswers } from '../actions'

const MAX_PREFERRED_NAME_LENGTH = 100
const MAX_FLIGHT_INFO_LENGTH = 500

type ProfileFields = {
  preferredName: string
  flightInfo: string
}

type SaveProfileFieldsState =
  | { status: 'success' }
  | { status: 'error'; message: string }

// Partial jsonb update, not a call to saveIntakeAnswers (participant/actions.ts):
// that one overwrites the whole intakeAnswers object, which would silently wipe
// emergencyContact/medicalConditions/specialNeeds/allergies, fields this page
// never shows and must never touch. userId comes only from the session, never
// a caller-supplied argument, same reasoning as saveAvatar/removeAvatar: a
// participant can only ever update their own row, by construction.
export const saveProfileFields = async (
  fields: ProfileFields
): Promise<SaveProfileFieldsState> => {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId || session.user.role !== 'participant') {
    return { status: 'error', message: 'Not authorized.' }
  }

  const preferredName = fields.preferredName.trim()
  const flightInfo = fields.flightInfo.trim()

  if (preferredName.length > MAX_PREFERRED_NAME_LENGTH) {
    return {
      status: 'error',
      message: `Preferred name can be at most ${MAX_PREFERRED_NAME_LENGTH} characters.`
    }
  }
  if (flightInfo.length > MAX_FLIGHT_INFO_LENGTH) {
    return {
      status: 'error',
      message: `Flight info can be at most ${MAX_FLIGHT_INFO_LENGTH} characters.`
    }
  }

  // Reuses getIntakeAnswers rather than a fresh query for the current
  // values: it already returns a fully-defaulted IntakeAnswers object
  // (every key present, blank-filled if null), the exact shape needed to
  // safely override just these two keys without risking an
  // under-populated jsonb write.
  const currentAnswers = await getIntakeAnswers()

  await db
    .update(participantProfiles)
    .set({
      intakeAnswers: { ...currentAnswers, preferredName, flightInfo },
      intakeUpdatedAt: new Date(),
      updatedAt: new Date()
    })
    .where(eq(participantProfiles.userId, userId))

  return { status: 'success' }
}
