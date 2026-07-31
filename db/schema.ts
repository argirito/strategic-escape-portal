import {
  boolean,
  date,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp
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

// Participant-specific data for this feature only. Retreat assignment,
// itinerary, uploads, and waiver status live in separate tables introduced
// by their own future specs.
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
