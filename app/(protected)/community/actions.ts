'use server'

import { and, asc, desc, eq, gt, lt, or, type SQL } from 'drizzle-orm'
import { del } from '@vercel/blob'
import { db } from '@/db'
import { communityMessages, retreatPhotos, users } from '@/db/schema'
import { auth } from '@/auth'
import { resolveRetreatAccess } from '../gallery/actions'
import { CommunityMessage, MessageCursor } from './types'

const MESSAGES_PAGE_SIZE = 30
const MAX_CONTENT_LENGTH = 500

// Pairs createdAt with id in both directions: two messages can share the
// same timestamp (concurrent sends), id is the tiebreaker that keeps
// cursor-based pagination stable instead of risking a skipped or repeated
// row at the boundary.
// and()/or() are typed to return SQL | undefined generally (they only
// actually return undefined when called with zero conditions), never true
// here with two fixed arguments each time, the `as SQL` reflects that.
const beforeCursorCondition = (cursor: MessageCursor) =>
  or(
    lt(communityMessages.createdAt, new Date(cursor.createdAt)),
    and(
      eq(communityMessages.createdAt, new Date(cursor.createdAt)),
      lt(communityMessages.id, cursor.id)
    )
  ) as SQL

const afterCursorCondition = (cursor: MessageCursor) =>
  or(
    gt(communityMessages.createdAt, new Date(cursor.createdAt)),
    and(
      eq(communityMessages.createdAt, new Date(cursor.createdAt)),
      gt(communityMessages.id, cursor.id)
    )
  ) as SQL

type MessageRow = {
  id: string
  authorUserId: string
  authorName: string | null
  authorEmail: string
  authorRole: 'admin' | 'participant'
  content: string | null
  photoId: string | null
  photoBlobUrl: string | null
  createdAt: Date
}

const toMessage = (row: MessageRow): CommunityMessage => ({
  id: row.id,
  authorUserId: row.authorUserId,
  authorName: row.authorName ?? row.authorEmail,
  authorRole: row.authorRole,
  content: row.content,
  // null both when the message never had a photo and when it did but the
  // photo was since deleted from the Gallery (the FK's ON DELETE SET NULL
  // already dropped photoId by the time this reads it), the left join just
  // returns no row either way, nothing extra to branch on here.
  photo:
    row.photoId && row.photoBlobUrl
      ? { id: row.photoId, blobUrl: row.photoBlobUrl }
      : null,
  createdAt: row.createdAt.toISOString()
})

const selectMessageRows = () =>
  db
    .select({
      id: communityMessages.id,
      authorUserId: communityMessages.authorUserId,
      authorName: users.name,
      authorEmail: users.email,
      authorRole: communityMessages.authorRole,
      content: communityMessages.content,
      photoId: retreatPhotos.id,
      photoBlobUrl: retreatPhotos.blobUrl,
      createdAt: communityMessages.createdAt
    })
    .from(communityMessages)
    .innerJoin(users, eq(communityMessages.authorUserId, users.id))
    .leftJoin(retreatPhotos, eq(communityMessages.photoId, retreatPhotos.id))

type GetCommunityMessagesState =
  | {
      status: 'success'
      retreatId: string
      messages: CommunityMessage[]
      hasMore: boolean
      currentUserId: string
      isAdmin: boolean
    }
  | { status: 'error'; message: string }

// Initial load and "load more" (via beforeCursor) share this one action.
// Queried newest-first so LIMIT caps the right end, reversed in JS to
// oldest-first for display, requirement: "más antiguo arriba, más reciente
// abajo". MESSAGES_PAGE_SIZE + 1 rows requested so hasMore is known without
// a separate count query, the extra row (if present) is trimmed before
// returning.
export const getCommunityMessages = async (
  requestedRetreatId?: string,
  beforeCursor?: MessageCursor
): Promise<GetCommunityMessagesState> => {
  const access = await resolveRetreatAccess(requestedRetreatId)
  if (access.status === 'error') return access

  const conditions = [eq(communityMessages.retreatId, access.retreatId)]
  if (beforeCursor) conditions.push(beforeCursorCondition(beforeCursor))

  const rows = await selectMessageRows()
    .where(and(...conditions))
    .orderBy(desc(communityMessages.createdAt), desc(communityMessages.id))
    .limit(MESSAGES_PAGE_SIZE + 1)

  const hasMore = rows.length > MESSAGES_PAGE_SIZE
  const page = rows.slice(0, MESSAGES_PAGE_SIZE).reverse()

  return {
    status: 'success',
    retreatId: access.retreatId,
    messages: page.map(toMessage),
    hasMore,
    currentUserId: access.userId,
    isAdmin: access.role === 'admin'
  }
}

type GetNewCommunityMessagesState =
  | { status: 'success'; messages: CommunityMessage[] }
  | { status: 'error'; message: string }

// Polling target: strictly newer than afterCursor (the most recent message
// already on screen), ascending so results can be appended to the bottom
// directly, no reversal needed. The client only ever calls this once it
// already has at least one message loaded (see CommunityThread.tsx), so
// afterCursor is always real in practice even though the type below doesn't
// need to force that.
export const getNewCommunityMessages = async (
  requestedRetreatId: string | undefined,
  afterCursor: MessageCursor
): Promise<GetNewCommunityMessagesState> => {
  const access = await resolveRetreatAccess(requestedRetreatId)
  if (access.status === 'error') return access

  const rows = await selectMessageRows()
    .where(
      and(
        eq(communityMessages.retreatId, access.retreatId),
        afterCursorCondition(afterCursor)
      )
    )
    .orderBy(asc(communityMessages.createdAt), asc(communityMessages.id))

  return { status: 'success', messages: rows.map(toMessage) }
}

type SendMessageState =
  | { status: 'success'; message: CommunityMessage }
  | { status: 'error'; message: string }

// content and any uploaded photo are inserted together, not two round
// trips (upload confirmation, then send): db.batch is Neon's own atomic
// multi-statement transaction API (drizzle-orm/neon-http has no
// db.transaction() support, same reasoning saveParticipantAssignments'
// own batch call documents), a failing second insert after a successful
// first would otherwise leave an orphaned retreat_photos row with no
// message pointing at it. ids and createdAt are generated here rather than
// left to the schema's own defaults so the just-sent message can be
// returned immediately without a re-select, and so the photo row and the
// message row agree on the same id up front for the batch.
export const sendCommunityMessage = async (input: {
  content: string
  blobUrl: string | null
  requestedRetreatId?: string
}): Promise<SendMessageState> => {
  const access = await resolveRetreatAccess(input.requestedRetreatId)
  if (access.status === 'error') return access

  const content = input.content.trim()
  if (!content && !input.blobUrl) {
    return { status: 'error', message: 'Write something or attach a photo.' }
  }
  if (content.length > MAX_CONTENT_LENGTH) {
    return {
      status: 'error',
      message: `Messages can be at most ${MAX_CONTENT_LENGTH} characters.`
    }
  }

  const messageId = crypto.randomUUID()
  const photoId = input.blobUrl ? crypto.randomUUID() : null
  const createdAt = new Date()

  if (photoId && input.blobUrl) {
    await db.batch([
      db.insert(retreatPhotos).values({
        id: photoId,
        retreatId: access.retreatId,
        uploadedByUserId: access.userId,
        blobUrl: input.blobUrl
      }),
      db.insert(communityMessages).values({
        id: messageId,
        retreatId: access.retreatId,
        authorUserId: access.userId,
        authorRole: access.role,
        content: content || null,
        photoId,
        createdAt
      })
    ])
  } else {
    await db.insert(communityMessages).values({
      id: messageId,
      retreatId: access.retreatId,
      authorUserId: access.userId,
      authorRole: access.role,
      content: content || null,
      photoId: null,
      createdAt
    })
  }

  const [author] = await db
    .select({ name: users.name, email: users.email })
    .from(users)
    .where(eq(users.id, access.userId))
    .limit(1)

  return {
    status: 'success',
    message: {
      id: messageId,
      authorUserId: access.userId,
      authorName: author?.name ?? author?.email ?? '',
      authorRole: access.role,
      content: content || null,
      photo:
        photoId && input.blobUrl ? { id: photoId, blobUrl: input.blobUrl } : null,
      createdAt: createdAt.toISOString()
    }
  }
}

type DeleteMessageState =
  | { status: 'success' }
  | { status: 'error'; message: string }

// Admin only, no exception for a participant deleting their own message
// (unlike the Gallery, where a participant can delete their own photo, see
// requirement: "A diferencia de la Galería... solo los admins moderan").
// Reimplements its own photo+blob cleanup rather than calling deletePhoto
// from gallery/actions.ts: that function's authorization rule (admin OR the
// photo's own uploader) doesn't match this one (admin only), calling it
// here would let a participant delete their own message's photo through
// deletePhoto's separate, looser rule.
export const deleteCommunityMessage = async (
  messageId: string
): Promise<DeleteMessageState> => {
  const session = await auth()
  if (!session?.user?.id || session.user.role !== 'admin') {
    return { status: 'error', message: 'Not authorized.' }
  }

  const [message] = await db
    .select({ id: communityMessages.id, photoId: communityMessages.photoId })
    .from(communityMessages)
    .where(eq(communityMessages.id, messageId))
    .limit(1)

  if (!message) {
    return { status: 'error', message: 'Message not found.' }
  }

  let blobUrlToDelete: string | null = null
  if (message.photoId) {
    const [photo] = await db
      .select({ blobUrl: retreatPhotos.blobUrl })
      .from(retreatPhotos)
      .where(eq(retreatPhotos.id, message.photoId))
      .limit(1)
    blobUrlToDelete = photo?.blobUrl ?? null
  }

  if (message.photoId) {
    await db.batch([
      db.delete(communityMessages).where(eq(communityMessages.id, messageId)),
      db.delete(retreatPhotos).where(eq(retreatPhotos.id, message.photoId))
    ])
  } else {
    await db
      .delete(communityMessages)
      .where(eq(communityMessages.id, messageId))
  }

  // Best effort, deliberately swallowed, same reasoning as
  // deleteBlobsQuietly in the event-content feature and deletePhoto in the
  // Gallery: the rows are already gone by the time this runs, an orphaned
  // blob left behind by a failed del() call is a minor storage-cost issue,
  // not something worth surfacing as an error to the admin over.
  if (blobUrlToDelete) {
    try {
      await del(blobUrlToDelete)
    } catch (error) {
      console.error('Failed to delete message photo blob:', error)
    }
  }

  return { status: 'success' }
}
