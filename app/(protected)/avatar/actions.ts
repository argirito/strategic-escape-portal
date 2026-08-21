'use server'

import { eq } from 'drizzle-orm'
import { del } from '@vercel/blob'
import { db } from '@/db'
import { users } from '@/db/schema'
import { auth } from '@/auth'

// Shared between admin and participant on purpose, colocated at this
// top-level (protected)/avatar path rather than under /admin or
// /participant, same reasoning as gallery/actions.ts and
// community/actions.ts: both roles use it, it doesn't belong to either.
//
// users.id is taken from the session, never from an argument, both actions
// below only ever touch the caller's own row, satisfying "a user can only
// change their own avatar" by construction rather than an explicit check.

type SaveAvatarState =
  | { status: 'success'; url: string }
  | { status: 'error'; message: string }

// Called once the client already has the uploaded blob's URL in hand (see
// uploadAvatarPhoto.ts), same two-step "upload then confirm via a Server
// Action" split gallery/actions.ts uses instead of an onUploadCompleted
// webhook, which is unreliable on localhost during development.
export const saveAvatar = async (blobUrl: string): Promise<SaveAvatarState> => {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) {
    return { status: 'error', message: 'Not authorized.' }
  }

  const [existing] = await db
    .select({ image: users.image })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)

  await db.update(users).set({ image: blobUrl }).where(eq(users.id, userId))

  // Best effort, deliberately swallowed, same reasoning as deletePhoto in
  // gallery/actions.ts: the row already points at the new image by the
  // time this runs, an orphaned old blob left behind by a failed del()
  // call is a minor storage-cost issue, not worth surfacing as an error.
  if (existing?.image) {
    try {
      await del(existing.image)
    } catch (error) {
      console.error('Failed to delete previous avatar blob:', error)
    }
  }

  return { status: 'success', url: blobUrl }
}

type RemoveAvatarState =
  | { status: 'success' }
  | { status: 'error'; message: string }

export const removeAvatar = async (): Promise<RemoveAvatarState> => {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) {
    return { status: 'error', message: 'Not authorized.' }
  }

  const [existing] = await db
    .select({ image: users.image })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)

  if (!existing?.image) {
    return { status: 'success' }
  }

  await db.update(users).set({ image: null }).where(eq(users.id, userId))

  try {
    await del(existing.image)
  } catch (error) {
    console.error('Failed to delete avatar blob:', error)
  }

  return { status: 'success' }
}
