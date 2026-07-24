# The Strategic Escape — Participant Portal

## What this is

A private participant portal for a premium five-day retreat business (thestrategicescape.com).
This is a portfolio project built to demonstrate senior-level frontend/full-stack skills for
an English-speaking remote job search (target: interviews starting October 2026). Priority is
interview defensibility: every part of the codebase must be explainable, including parts
scaffolded by an AI agent.

## Business context

- Real business, run by two co-founders (referred to here as "the admins").
- The retreat website already promises participants a private portal as step 4 of its booking
  funnel. This portal does not exist yet; we are building it from scratch.
- Retreat dates mentioned on the site: November 2026 and March 2027.
  **TBC: no participants had signed up for November as of the questionnaire. Whether November
  2026 is still the real target date is unconfirmed. Do not assume it as a hard deadline.**

## Users and roles

- **Admins** (the two co-founders): manage itinerary, approve content, message participants.
  Possibly one assistant added later, not for v1.
- **Participants**: view their own itinerary, upload photos/video/text, chat with the group,
  receive reminders, sign a waiver, watch pre-recorded coaching videos.
- No public/anonymous access. No payment flows inside the app (payment happens on the main
  website or offline; not in scope for this portal).

## Core domain rules

- Itinerary: same activities across a trip, but the schedule **varies per participant per day**.
  **TBC: level of detail (exact times vs. morning/afternoon/evening blocks) is unconfirmed.**
  Build the data model to support per-participant, per-day entries either way.
- Itinerary locks once the trip starts, but admins can still edit after lock if needed.
- Participants see only their own uploaded content, but there's a shared chat/community space.
- Admins can require approval before participant-uploaded content becomes visible to the group.
- Portal access expires a couple of weeks after the retreat ends (not a permanent keepsake).
- Audience is global (all time zones). English only for v1, no i18n needed.
- Users are 35-55, medium tech comfort: keep auth and navigation simple. This is a big part of
  why magic link auth (no passwords) was chosen.

## Stack (decided)

- Next.js App Router, deployed on Vercel
- Auth.js with magic link login (no passwords, fits the low-friction audience)
- Postgres (Neon or Supabase, not yet finalized)
- Vercel Blob for photo storage
- Vimeo embeds for pre-recorded coaching videos
- PWA with Web Push notifications (no Capacitor, no App Store distribution)
  - iOS Web Push works on 16.4+ outside the EU, which covers the 100% US-based audience
  - PWA checklist: 180x180 icon with solid background, manifest with standalone display and
    theme-color, splash screen to avoid white flash on launch, install screenshots for the
    confirmation email

## Out of scope for v1

- In-app payments (card/PayPal support is a possible future roadmap item, not now)
- Multi-language support
- Reusing the platform for other trips/destinations (may come later, not a v1 concern)
- Full legal/compliance waiver system beyond a basic in-app consent flow

## Branding

- Primary color: #dfa89f (dusty pink/coral)
- Secondary accent color: #1d4f56 (teal)
- Font: Libre Baskerville (serif)
- Wordmark: "The" in italic, "Strategic Escape" in regular weight, same font family
- Logo: compass/airplane icon in a circle, available in two variants (teal circle + pink icon,
  and pink icon only on transparent background)

## Working style / conventions

- Spec-first: before implementing a non-trivial feature, write a short spec (what it does,
  acceptance criteria, edge cases) and get it reviewed before implementation starts.
- Arrow functions only (`const fn = () => {}`), never function declarations.
- TypeScript strict mode.
- Code, comments, and strings in English. No em dash (—) in any written text; use commas,
  periods, or parentheses instead.
- All business logic (data model, permissions, auth flow, key tests) is written or
  heavy-reviewed line by line before being committed. Scaffolding and third-party
  integration wiring can be delegated, but every part of the codebase must be fully
  understandable and explainable in a technical interview, regardless of authorship.
- No invented metrics, data, or business rules. If something is unconfirmed, mark it TBC and
  ask rather than assume.

## Rules learned during this project

(this section grows as we go, add one line per mistake corrected)
