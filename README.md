# The Strategic Escape — Participant Portal

![CI](https://github.com/argirito/strategic-escape-portal/actions/workflows/ci.yml/badge.svg)

A participant management portal for [The Strategic Escape](https://www.thestrategicescape.com/), a small-group business retreat for founders and CEOs. A production tool used by the retreat's organizers to manage participants, invitations, and itineraries for each cohort.

## What it does

- **Invite-only participant management**: admins invite participants by email, no self-service signup exists anywhere in the app
- **Passwordless authentication** via magic link (email), with an explicit confirmation step to prevent automated email scanners from consuming the sign-in token before the user clicks it
- **Itinerary builder**: admins build a day-by-day retreat schedule; participants view their own itinerary
- More features in progress (see below)

## Tech stack

- **Framework**: Next.js (App Router), TypeScript
- **Auth**: Auth.js v5, email provider via Resend, database sessions
- **Database**: PostgreSQL (Neon), Drizzle ORM
- **Styling**: Tailwind CSS v4, shadcn/ui (Radix primitives, Nova style), a custom brand theme derived from the client's own site
- **Email**: Resend
- **File storage**: Vercel Blob
- **Video**: Vimeo embeds
- **PWA**: Web Push notifications (native, no Capacitor/app store dependency)
- **CI**: GitHub Actions (type-check, lint, build on every push/PR)
- **Deployment**: Vercel

## Notable technical decisions

- **Invite-only by design**: the Auth.js adapter's `createUser` is overridden to throw, as a backstop against any accidental self-service account creation, the `signIn` callback is the primary defense.
- **Magic link confirmation page**: the sign-in email links to an internal confirmation page instead of the real Auth.js callback URL directly. This closes a real-world issue where automated email scanners were pre-visiting and consuming single-use tokens before the actual human click. The confirmation page validates that the callback URL is both well-formed and same-origin, closing an open-redirect gap a syntax-only check would leave open, and uses a plain `<a>` (not `next/link`) for the confirm action specifically to avoid Next.js's link-prefetch behavior consuming the token itself.
- **Design tokens over ad-hoc styling**: brand colors and typography were extracted from the client's live site and turned into a proper Tailwind v4 `@theme` (full color scales, not single hex values), then mapped onto shadcn/ui's semantic variables, so every installed component inherits the brand automatically.

## Getting started

```bash
npm install
cp .env.local.example .env.local
# fill in the required environment variables (see below)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

See `.env.local.example` for the full list. At minimum you'll need a Postgres connection string (Neon), Resend API credentials, and Auth.js configuration.

### Database

```bash
npm run db:generate   # generate Drizzle migrations from schema changes
npm run db:migrate    # apply migrations
npm run db:push       # push schema directly (dev only)
```

## Project status

This is an active work in progress. Implemented so far: magic link authentication (with the confirmation-page hardening above), participant invitation, and the itinerary builder. Still in progress: a waiver/consent gate for participants before the retreat, and further screens using the shared design system.
