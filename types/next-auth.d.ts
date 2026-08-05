import type { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: {
      role: 'admin' | 'participant'
      // Only meaningful for role: 'participant' (admins have no
      // participant_profiles row, see auth.ts's session callback), always
      // false for admins.
      waiverAccepted: boolean
    } & DefaultSession['user']
  }
}
