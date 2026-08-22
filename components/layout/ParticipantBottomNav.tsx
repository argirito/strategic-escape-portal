'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { CalendarDays, Images, MessageCircle, User } from 'lucide-react'
import { cn } from '@/lib/utils'

const TABS = [
  {
    href: '/participant',
    label: 'Itinerary',
    icon: CalendarDays,
    isActive: (pathname: string) => pathname === '/participant'
  },
  {
    href: '/participant/gallery',
    label: 'Gallery',
    icon: Images,
    isActive: (pathname: string) => pathname.startsWith('/participant/gallery')
  },
  {
    href: '/participant/community',
    label: 'Community',
    icon: MessageCircle,
    isActive: (pathname: string) =>
      pathname.startsWith('/participant/community')
  },
  {
    href: '/participant/profile',
    label: 'Profile',
    icon: User,
    isActive: (pathname: string) => pathname.startsWith('/participant/profile')
  }
] as const

// Itinerary uses an exact match, not startsWith: every other tab's route
// also starts with /participant, startsWith('/participant') would light up
// Itinerary on every single participant page.
//
// Fixed at the bottom, identical on mobile and desktop, no scroll-based
// hide/reveal (requirements 3-4 of the spec). Self-excludes on
// /participant/waiver rather than having the (Server Component) layout
// exclude it from outside: a participant there hasn't accepted the waiver
// yet, every other tab's page already redirects straight back to it, so
// showing tabs that lead nowhere useful isn't worth the extra complexity.
export const ParticipantBottomNav = () => {
  const pathname = usePathname()
  if (pathname === '/participant/waiver') return null

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 flex border-t border-input bg-background px-1 pt-1"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 0.25rem)' }}
    >
      {TABS.map(({ href, label, icon: Icon, isActive }) => {
        const active = isActive(pathname)
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'mx-1 flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 text-xs',
              active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground'
            )}
          >
            <Icon className="size-5" />
            <span>{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
