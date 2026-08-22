import {
  boolean,
  date,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique
} from 'drizzle-orm/pg-core'
import type { AdapterAccountType } from 'next-auth/adapters'

export const roleEnum = pgEnum('role', ['admin', 'participant'])

// Auth.js core tables. Shape and column names follow the official Drizzle
// adapter reference schema (see @auth/drizzle-adapter/src/lib/pg.ts) so the
// adapter's built-in queries work unmodified. `role` is the one addition
// this project needs on top of that reference shape.
export const users = pgTable('users', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text('name'),
  email: text('email').notNull().unique(),
  emailVerified: timestamp('email_verified', { withTimezone: true }),
  image: text('image'),
  role: roleEnum('role').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow()
})

// Kept for @auth/drizzle-adapter's schema contract even though v1 only uses
// the Resend (magic link) provider and never links an OAuth account.
export const accounts = pgTable(
  'accounts',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: text('type').$type<AdapterAccountType>().notNull(),
    provider: text('provider').notNull(),
    providerAccountId: text('provider_account_id').notNull(),
    refresh_token: text('refresh_token'),
    access_token: text('access_token'),
    expires_at: integer('expires_at'),
    token_type: text('token_type'),
    scope: text('scope'),
    id_token: text('id_token'),
    session_state: text('session_state')
  },
  (account) => [
    primaryKey({ columns: [account.provider, account.providerAccountId] })
  ]
)

export const sessions = pgTable('sessions', {
  sessionToken: text('session_token').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expires: timestamp('expires', { withTimezone: true }).notNull()
})

export const verificationTokens = pgTable(
  'verification_tokens',
  {
    identifier: text('identifier').notNull(),
    token: text('token').notNull(),
    expires: timestamp('expires', { withTimezone: true }).notNull()
  },
  (verificationToken) => [
    primaryKey({
      columns: [verificationToken.identifier, verificationToken.token]
    })
  ]
)

// Free-text answers for the optional intake form (Feature 5), all string,
// all optional, no validated shape. Colocated with the jsonb column below
// rather than in an app/ types file, participant_profiles.intakeAnswers is
// the thing being typed.
export type IntakeAnswers = {
  preferredName: string
  emergencyContact: string
  flightInfo: string
  specialNeeds: string
  medicalConditions: string
  allergies: string
}

// Participant-specific data for this feature only. Retreat assignment and
// itinerary live in separate tables. Waiver acceptance and intake answers
// (Feature 5) live directly on this row, uploads are a future spec.
export const participantProfiles = pgTable('participant_profiles', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  // Set at invite time (see admin/invite/actions.ts). Nullable: a participant
  // isn't assigned to a retreat until an admin invites them with one chosen,
  // and reassignment isn't supported yet (a separate future spec). ON DELETE
  // SET NULL rather than cascade, deleting a retreat shouldn't delete the
  // participant account tied to it.
  retreatId: text('retreat_id').references(() => retreats.id, {
    onDelete: 'set null'
  }),
  // Set alongside retreatId at invite time, retreat.endDate + a fixed number
  // of days (see ACCESS_EXPIRY_DAYS in admin/invite/actions.ts). Null until
  // then, while null, requirement 6's access-expiry check never fires.
  accessExpiresAt: timestamp('access_expires_at', { withTimezone: true }),
  // Set once, by acceptWaiver (app/(protected)/participant/waiver/actions.ts),
  // never cleared. waiverVersion identifies which text was accepted (a plain
  // string tag, e.g. "v1", not a foreign key to any stored copy of the text).
  waiverAcceptedAt: timestamp('waiver_accepted_at', { withTimezone: true }),
  waiverVersion: text('waiver_version'),
  // Optional, editable any number of times, see saveIntakeAnswers
  // (app/(protected)/participant/actions.ts). intakeUpdatedAt is null until
  // the first save, same as intakeAnswers itself.
  intakeAnswers: jsonb('intake_answers').$type<IntakeAnswers>(),
  intakeUpdatedAt: timestamp('intake_updated_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
})

export const retreats = pgTable('retreats', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  startDate: date('start_date', { mode: 'string' }).notNull(),
  endDate: date('end_date', { mode: 'string' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow()
})

export const events = pgTable('events', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  retreatId: text('retreat_id')
    .notNull()
    .references(() => retreats.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description').notNull(),
  imageUrl: text('image_url'),
  isGroupEvent: boolean('is_group_event').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow()
})

// participant_id intentionally references users.id directly (not
// participant_profiles.id), matching the invitation flow's model of a
// participant as a users row with role = 'participant'. Enforced in the
// Server Actions, not the DB: Postgres can't express an FK condition on a
// sibling column of the referenced table without a trigger.
export const participantsEvents = pgTable('participants_events', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  participantId: text('participant_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  eventId: text('event_id')
    .notNull()
    .references(() => events.id, { onDelete: 'cascade' }),
  // No withTimezone, unlike every other timestamp in this schema: these
  // store the retreat venue's local wall-clock time as-is, and must never
  // be reinterpreted through a timezone at read time. mode: "string" so
  // Drizzle passes the literal "YYYY-MM-DD HH:mm:ss" through untouched
  // instead of round-tripping it through a JS Date object, which always
  // carries an implicit UTC instant and would silently reintroduce a
  // timezone conversion.
  startDatetime: timestamp('start_datetime', { mode: 'string' }).notNull(),
  endDatetime: timestamp('end_datetime', { mode: 'string' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow()
})

// The day a photo groups under (Feature 7) is never stored, it's always
// date(createdAt) at read time, deliberately: asking an uploader to pick a
// day would be one more step in the way of "just add the photo", and
// createdAt already carries that information. uploadedByUserId references
// users.id directly, not participant_profiles.id, same reasoning as
// participantsEvents.participantId above, an admin can upload here too and
// has no participant_profiles row at all. No blobPathname column: del()
// from @vercel/blob accepts the full URL directly, same as
// deleteBlobsQuietly in the event-content feature already does, a separate
// pathname would just duplicate what blobUrl already holds.
export const retreatPhotos = pgTable('retreat_photos', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  retreatId: text('retreat_id')
    .notNull()
    .references(() => retreats.id, { onDelete: 'cascade' }),
  uploadedByUserId: text('uploaded_by_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  blobUrl: text('blob_url').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow()
})

// Feature 8: a shared chat-style thread per retreat. authorRole is stored
// explicitly rather than derived from a join against users at render time,
// same "denormalize what's read constantly and never changes" reasoning as
// storing it directly here. photoId is nullable and ON DELETE SET NULL:
// deleting a photo from the Gallery (retreat_photos, unchanged from Feature
// 7) leaves this message's text (if it had any) intact and just drops the
// image reference, no application code has to know about or coordinate
// that cascade, Postgres does it. The inverse (deleting a message with a
// photo also deletes the retreat_photos row and its blob) is application
// logic in deleteCommunityMessage, not modeled here, Postgres has no way to
// express "cascade only in this one direction."
//
// "content or photoId, not both null" is enforced in sendCommunityMessage
// only, not a CHECK constraint, no table in this schema uses one, this
// project's convention has consistently been validation at the Server
// Action layer.
export const communityMessages = pgTable('community_messages', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  retreatId: text('retreat_id')
    .notNull()
    .references(() => retreats.id, { onDelete: 'cascade' }),
  authorUserId: text('author_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  authorRole: roleEnum('author_role').notNull(),
  content: text('content'),
  photoId: text('photo_id').references(() => retreatPhotos.id, {
    onDelete: 'set null'
  }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow()
})

// Feature 12 (Tablon de anuncios / Web Push). participantId in both
// announcementReads and pushSubscriptions references users.id directly,
// not participant_profiles.id, same established convention as
// participantsEvents.participantId and retreatPhotos.uploadedByUserId
// above: a participant is a users row with role = 'participant'.
export const announcements = pgTable('announcements', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  retreatId: text('retreat_id')
    .notNull()
    .references(() => retreats.id, { onDelete: 'cascade' }),
  createdByAdminId: text('created_by_admin_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  body: text('body').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow()
})

// Presence of a row for (announcementId, participantId) means read,
// absence means unread, no boolean column. The unique constraint is what
// makes "mark as read" idempotent, an onConflictDoNothing insert rather
// than needing a select-then-insert check.
export const announcementReads = pgTable(
  'announcement_reads',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    announcementId: text('announcement_id')
      .notNull()
      .references(() => announcements.id, { onDelete: 'cascade' }),
    participantId: text('participant_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    readAt: timestamp('read_at', { withTimezone: true })
      .notNull()
      .defaultNow()
  },
  (table) => [unique().on(table.announcementId, table.participantId)]
)

// unique() on participantId: only one active device/subscription per
// participant, a new subscribe replaces the old one (upsert on this same
// unique column) rather than accumulating rows, per the spec.
export const pushSubscriptions = pgTable('push_subscriptions', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  participantId: text('participant_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  endpoint: text('endpoint').notNull(),
  p256dh: text('p256dh').notNull(),
  auth: text('auth').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow()
})
