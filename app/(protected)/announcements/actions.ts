'use server'

import { and, desc, eq, isNull, sql } from 'drizzle-orm'
import { db } from '@/db'
import {
  announcementReads,
  announcements,
  participantProfiles,
  pushSubscriptions,
  users
} from '@/db/schema'
import { auth } from '@/auth'
import { resolveRetreatAccess } from '../gallery/actions'
import { sendPushNotification } from '@/lib/webPush/sendPush'

const MAX_TITLE_LENGTH = 200
const MAX_BODY_LENGTH = 2000

export type AnnouncementListItem = {
  id: string
  title: string
  body: string
  createdAt: string
  authorName: string
  // Only meaningful for a participant caller (whether they've read it).
  // Always false for an admin caller, admins have no read state of their
  // own, unused by the admin history view.
  isRead: boolean
}

type GetAnnouncementsState =
  | { status: 'success'; retreatId: string; announcements: AnnouncementListItem[] }
  | { status: 'error'; message: string }

// Shared by both the admin history view and the participant bell dropdown,
// same resolveRetreatAccess reused from Gallery/Community: a participant
// only ever sees their own retreat's announcements, an admin sees whatever
// retreatId they pass in.
export const getAnnouncements = async (
  requestedRetreatId?: string
): Promise<GetAnnouncementsState> => {
  const access = await resolveRetreatAccess(requestedRetreatId)
  if (access.status === 'error') return access

  const rows = await db
    .select({
      id: announcements.id,
      title: announcements.title,
      body: announcements.body,
      createdAt: announcements.createdAt,
      authorName: users.name,
      authorEmail: users.email,
      readAt: announcementReads.readAt
    })
    .from(announcements)
    .innerJoin(users, eq(users.id, announcements.createdByAdminId))
    .leftJoin(
      announcementReads,
      and(
        eq(announcementReads.announcementId, announcements.id),
        eq(announcementReads.participantId, access.userId)
      )
    )
    .where(eq(announcements.retreatId, access.retreatId))
    .orderBy(desc(announcements.createdAt))

  return {
    status: 'success',
    retreatId: access.retreatId,
    announcements: rows.map((row) => ({
      id: row.id,
      title: row.title,
      body: row.body,
      createdAt: row.createdAt.toISOString(),
      authorName: row.authorName ?? row.authorEmail,
      isRead: row.readAt !== null
    }))
  }
}

type GetUnreadCountState = { status: 'success'; count: number }

// Participant-only in practice (AnnouncementBell only mounts for
// participants), but treats any resolveRetreatAccess failure (not
// authorized, or no retreat assigned yet) as a plain 0 rather than
// propagating an error: a bell badge has nothing more useful to show
// either way, no fetched-state error UI needed for this.
export const getUnreadAnnouncementCount =
  async (): Promise<GetUnreadCountState> => {
    const access = await resolveRetreatAccess()
    if (access.status === 'error' || access.role !== 'participant') {
      return { status: 'success', count: 0 }
    }

    const [row] = await db
      .select({ count: sql<number>`count(*)` })
      .from(announcements)
      .leftJoin(
        announcementReads,
        and(
          eq(announcementReads.announcementId, announcements.id),
          eq(announcementReads.participantId, access.userId)
        )
      )
      .where(
        and(
          eq(announcements.retreatId, access.retreatId),
          isNull(announcementReads.id)
        )
      )

    return { status: 'success', count: Number(row?.count ?? 0) }
  }

// Best effort, awaited (not fire-and-forget): a Server Action's execution
// isn't guaranteed to continue after it returns in a serverless
// environment, an unawaited promise here would risk never actually
// sending. Its own failures are caught below and never turn into an error
// response, matching the spec's explicit requirement that announcement
// creation must not fail because a push send failed.
const sendAnnouncementPush = async (
  retreatId: string,
  title: string,
  body: string
): Promise<void> => {
  const subscriptions = await db
    .select({
      endpoint: pushSubscriptions.endpoint,
      p256dh: pushSubscriptions.p256dh,
      auth: pushSubscriptions.auth
    })
    .from(pushSubscriptions)
    .innerJoin(
      participantProfiles,
      eq(participantProfiles.userId, pushSubscriptions.participantId)
    )
    .where(eq(participantProfiles.retreatId, retreatId))

  await Promise.all(
    subscriptions.map((subscription) =>
      sendPushNotification(subscription, { title, body })
    )
  )
}

type CreateAnnouncementState =
  | { status: 'success'; announcement: AnnouncementListItem }
  | { status: 'error'; message: string }

export const createAnnouncement = async (input: {
  title: string
  body: string
  requestedRetreatId?: string
}): Promise<CreateAnnouncementState> => {
  const access = await resolveRetreatAccess(input.requestedRetreatId)
  if (access.status === 'error') return access
  if (access.role !== 'admin') {
    return { status: 'error', message: 'Not authorized.' }
  }

  const title = input.title.trim()
  const body = input.body.trim()

  if (!title || !body) {
    return { status: 'error', message: 'Title and body are required.' }
  }
  if (title.length > MAX_TITLE_LENGTH) {
    return {
      status: 'error',
      message: `Title can be at most ${MAX_TITLE_LENGTH} characters.`
    }
  }
  if (body.length > MAX_BODY_LENGTH) {
    return {
      status: 'error',
      message: `Body can be at most ${MAX_BODY_LENGTH} characters.`
    }
  }

  const announcementId = crypto.randomUUID()
  const createdAt = new Date()

  await db.insert(announcements).values({
    id: announcementId,
    retreatId: access.retreatId,
    createdByAdminId: access.userId,
    title,
    body,
    createdAt
  })

  const [admin] = await db
    .select({ name: users.name, email: users.email })
    .from(users)
    .where(eq(users.id, access.userId))
    .limit(1)

  try {
    await sendAnnouncementPush(access.retreatId, title, body)
  } catch (error) {
    console.error('Failed to fan out push notifications:', error)
  }

  return {
    status: 'success',
    announcement: {
      id: announcementId,
      title,
      body,
      createdAt: createdAt.toISOString(),
      authorName: admin?.name ?? admin?.email ?? '',
      isRead: false
    }
  }
}

type MarkReadState = { status: 'success' } | { status: 'error'; message: string }

export const markAnnouncementRead = async (
  announcementId: string
): Promise<MarkReadState> => {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId || session.user.role !== 'participant') {
    return { status: 'error', message: 'Not authorized.' }
  }

  try {
    await db
      .insert(announcementReads)
      .values({ announcementId, participantId: userId })
      .onConflictDoNothing()
  } catch (error) {
    console.error('Failed to mark announcement as read:', error)
    return { status: 'error', message: 'Could not mark as read.' }
  }

  return { status: 'success' }
}

type PushSubscriptionInput = {
  endpoint: string
  p256dh: string
  auth: string
}

type SubscribeState = { status: 'success' } | { status: 'error'; message: string }

// Upsert on the unique participantId column, not delete-then-insert: only
// one active device per participant, a new subscribe atomically replaces
// whatever was there before, per the spec.
export const subscribeToPush = async (
  subscription: PushSubscriptionInput
): Promise<SubscribeState> => {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId || session.user.role !== 'participant') {
    return { status: 'error', message: 'Not authorized.' }
  }

  await db
    .insert(pushSubscriptions)
    .values({ participantId: userId, ...subscription })
    .onConflictDoUpdate({
      target: pushSubscriptions.participantId,
      set: subscription
    })

  return { status: 'success' }
}

// Removes this participant's subscription row only, never touches the
// browser's own notification permission, that can only be revoked by the
// participant from their own device settings.
export const unsubscribeFromPush = async (): Promise<SubscribeState> => {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId || session.user.role !== 'participant') {
    return { status: 'error', message: 'Not authorized.' }
  }

  await db
    .delete(pushSubscriptions)
    .where(eq(pushSubscriptions.participantId, userId))

  return { status: 'success' }
}
