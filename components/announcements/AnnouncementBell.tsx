'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Bell } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@/components/ui/accordion'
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

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)
    if (nextOpen && items === null) {
      getAnnouncements().then((result) => {
        if (result.status === 'success') setItems(result.announcements)
      })
    }
  }

  // Only decrements the badge the first time a given announcement is
  // expanded, re-expanding an already-read one is a no-op.
  const handleExpand = (announcementId: string) => {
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
            <Accordion
              type="single"
              collapsible
              onValueChange={(value) => {
                if (value) handleExpand(value)
              }}
              className="max-h-[60vh] overflow-y-auto"
            >
              {items.map((item) => (
                <AccordionItem key={item.id} value={item.id}>
                  <AccordionTrigger
                    className={cn(!item.isRead && 'font-semibold')}
                  >
                    <span className="flex items-center gap-2">
                      {!item.isRead && (
                        <span
                          aria-hidden="true"
                          className="size-2 shrink-0 rounded-full bg-primary"
                        />
                      )}
                      {item.title}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="whitespace-pre-wrap">{item.body}</p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
