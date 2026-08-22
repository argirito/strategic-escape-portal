'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Bell, Info } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  getAnnouncements,
  getUnreadAnnouncementCount,
  markAnnouncementRead,
  type AnnouncementListItem
} from '@/app/(protected)/announcements/actions'

const POLL_INTERVAL_MS = 3000

// Fixed top-right, mounted once in participant/layout.tsx (not inside any
// individual page's own header): confirmed directly that the participant
// header is no longer consistent across the 4 tabs (hidden on mobile on
// /participant, absent entirely on Gallery/Community/Profile), there's no
// single "the header" left to put this in. Visible on every participant
// screen, mobile and desktop, regardless of that page's own layout.
export const AnnouncementBell = () => {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(0)
  const [items, setItems] = useState<AnnouncementListItem[] | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // Polls the unread count every 3s while the tab is visible, paused via
  // the Page Visibility API when it isn't, same pattern (and the same
  // idempotent stopPolling-first guard against stacking intervals) already
  // established and fixed in CommunityThread.tsx. Reopened directly by the
  // user after trying the no-polling version live: the badge going stale
  // between tab switches (originally a confirmed, accepted limitation)
  // turned out to matter more in practice than expected. Skipped entirely
  // on the waiver gate page, same reasoning as ParticipantBottomNav's own
  // self-exclusion there: nothing to show before the waiver is accepted.
  useEffect(() => {
    if (pathname === '/participant/waiver') return

    let intervalId: ReturnType<typeof setInterval> | null = null

    const poll = () => {
      getUnreadAnnouncementCount().then((result) => setCount(result.count))
    }

    const stopPolling = () => {
      if (intervalId) clearInterval(intervalId)
      intervalId = null
    }

    const startPolling = () => {
      stopPolling()
      poll()
      intervalId = setInterval(poll, POLL_INTERVAL_MS)
    }

    if (document.visibilityState === 'visible') startPolling()

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') startPolling()
      else stopPolling()
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      stopPolling()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [pathname])

  if (pathname === '/participant/waiver') return null

  // Always refetches on open, not just the first time: confirmed directly
  // that with the old "only if items === null" guard, an announcement
  // created after the dialog had already been opened once (e.g. picked up
  // by the badge's 3s polling) never showed up in the list until a full
  // page reload, the list was cached forever after its first fetch.
  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)
    if (nextOpen) {
      setExpandedId(null)
      getAnnouncements().then((result) => {
        if (result.status === 'success') setItems(result.announcements)
      })
    }
  }

  // Toggles which single bubble is expanded (clicking the open one closes
  // it, clicking another switches to it). Marking as read only happens the
  // first time a given announcement is expanded, re-expanding an
  // already-read one is a no-op for the count/backend call.
  const handleToggle = (announcementId: string) => {
    setExpandedId((prev) => (prev === announcementId ? null : announcementId))

    const target = items?.find((item) => item.id === announcementId)
    if (!target || target.isRead) return

    setItems(
      (prev) =>
        prev?.map((item) =>
          item.id === announcementId ? { ...item, isRead: true } : item
        ) ?? null
    )
    setCount((prev) => Math.max(0, prev - 1))
    markAnnouncementRead(announcementId)
  }

  return (
    <>
      <button
        type="button"
        aria-label="Announcements"
        onClick={() => handleOpenChange(true)}
        className="fixed top-4 right-4 z-50 flex size-11 items-center justify-center rounded-full border border-input bg-background"
      >
        <Bell className="size-5 text-foreground" />
        {count > 0 && (
          <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Announcements</DialogTitle>
          </DialogHeader>

          {items === null ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No announcements yet.
            </p>
          ) : (
            <div className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto">
              {items.map((item) => {
                const isExpanded = expandedId === item.id
                return (
                  // Same rounded-pill shape and fill/outline treatment as
                  // RetreatDayTabs.tsx's day pills, reused rather than
                  // reinvented, per direct feedback wanting the same "bubble"
                  // look as the itinerary. Unread uses a light blue fill
                  // (sky-100, not this project's brand teal/rose, a
                  // deliberate one-off for an "unread" signal distinct from
                  // brand color) with dark title text; read fades to the
                  // existing muted/gray token, same as a browsed-away tab.
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleToggle(item.id)}
                    className={cn(
                      'flex flex-col gap-1 rounded-2xl px-4 py-3 text-left transition-colors',
                      item.isRead ? 'bg-muted' : 'bg-sky-100'
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Info
                        aria-hidden="true"
                        className={cn(
                          'size-4 shrink-0',
                          item.isRead ? 'text-muted-foreground' : 'text-foreground'
                        )}
                      />
                      <span
                        className={cn(
                          'flex-1 text-base font-semibold',
                          item.isRead ? 'text-muted-foreground' : 'text-foreground'
                        )}
                      >
                        {item.title}
                      </span>
                    </span>
                    {isExpanded && (
                      <p
                        className={cn(
                          'pl-6 text-sm font-normal whitespace-pre-wrap',
                          item.isRead ? 'text-muted-foreground' : 'text-foreground/80'
                        )}
                      >
                        {item.body}
                      </p>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
