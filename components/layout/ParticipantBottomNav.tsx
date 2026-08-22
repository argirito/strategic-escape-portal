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
// Mobile-only (md:hidden) and icon-only, no visible label: revised directly
// by the user after seeing it live, overriding this feature's own spec
// (requirements 3 and 7 originally called for identical mobile/desktop
// treatment and always-visible labels). aria-label carries the label for
// screen readers since there's no visible text to do that job anymore.
// Self-excludes on /participant/waiver rather than having the (Server
// Component) layout exclude it from outside: a participant there hasn't
// accepted the waiver yet, every other tab's page already redirects
// straight back to it, so showing tabs that lead nowhere useful isn't
// worth the extra complexity.
export const ParticipantBottomNav = () => {
  const pathname = usePathname()
  if (pathname === '/participant/waiver') return null

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 flex justify-around border-t border-input bg-background px-2 pt-2 md:hidden"
      style={{
        paddingBottom: 'calc(env(safe-area-inset-bottom) + 0.5rem)',
        // Forces its own compositing layer: mitigates a known iOS Safari
        // quirk where a `fixed` element visibly shifts/gets clipped while
        // the address bar collapses or expands during scroll, reported
        // directly ("si subo con el scroll se oculta un poco el menu").
        transform: 'translateZ(0)'
      }}
    >
      {TABS.map(({ href, label, icon: Icon, isActive }) => {
        const active = isActive(pathname)
        return (
          <Link
            key={href}
            href={href}
            aria-label={label}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex size-12 items-center justify-center rounded-full',
              active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground'
            )}
          >
            <Icon className="size-6" />
          </Link>
        )
      })}
    </nav>
  )
}
