'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, MessageCircle } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { Button } from '@/components/ui/button'
import {
  deleteCommunityMessage,
  getCommunityMessages,
  getNewCommunityMessages
} from '@/app/(protected)/community/actions'
import { CommunityMessage, MessageCursor } from '@/app/(protected)/community/types'
import { MessageBubble } from './MessageBubble'
import { MessageComposer } from './MessageComposer'
import { PhotoModal } from '../gallery/PhotoModal'
import type { GalleryPhoto } from '../gallery/PhotoGallery'

const POLL_INTERVAL_MS = 3000
const NEAR_BOTTOM_THRESHOLD_PX = 150

type CommunityThreadProps = {
  retreatId: string
  initialMessages: CommunityMessage[]
  initialHasMore: boolean
  currentUserId: string
  isAdmin: boolean
  // Default (false, admin's usage): message list capped at max-h-[60vh]
  // inside a normal-flow card. true (participant's mobile page): grows to
  // fill whatever height its flex-column ancestor gives it instead, so the
  // thread actually fills the screen instead of leaving empty space below
  // a capped card.
  fullHeight?: boolean
}

// messages is real client state here, not a plain prop refreshed via
// router.refresh() the way PhotoGallery.tsx handles its own updates: a
// full Server Component re-render every 3 seconds (or on every send) would
// be far heavier than this needs, and would reset scroll position on every
// poll. Polling and sending both append directly to local state instead.
export const CommunityThread = ({
  retreatId,
  initialMessages,
  initialHasMore,
  currentUserId,
  isAdmin,
  fullHeight = false
}: CommunityThreadProps) => {
  const [messages, setMessages] = useState(initialMessages)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [openPhoto, setOpenPhoto] = useState<GalleryPhoto | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CommunityMessage | null>(
    null
  )

  const messagesRef = useRef(messages)
  const containerRef = useRef<HTMLDivElement>(null)
  const hasScrolledInitially = useRef(false)

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  // Lands on the most recent message the first time the thread renders,
  // same as opening any chat. Only once, guarded by the ref: messages
  // changing afterward (polling, sending, loading more) each manage their
  // own scroll behavior below, this effect isn't meant to re-fire for those.
  useEffect(() => {
    if (hasScrolledInitially.current) return
    hasScrolledInitially.current = true
    const container = containerRef.current
    if (container) container.scrollTop = container.scrollHeight
  }, [])

  const isNearBottom = () => {
    const container = containerRef.current
    if (!container) return true
    return (
      container.scrollHeight - container.scrollTop - container.clientHeight <
      NEAR_BOTTOM_THRESHOLD_PX
    )
  }

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      const container = containerRef.current
      if (container) container.scrollTop = container.scrollHeight
    })
  }

  const appendIncomingMessages = (incoming: CommunityMessage[]) => {
    if (incoming.length === 0) return
    // Read before the state update below, not after: appending taller
    // content changes what "near the bottom" means for the *next* check,
    // this has to reflect where the user actually was a moment ago.
    const wasNearBottom = isNearBottom()
    setMessages((prev) => {
      // Deduplicated by id, not just appended: confirmed directly that two
      // overlapping poll() calls (e.g. right after a visibility change
      // interrupts an in-flight one) can both resolve against the same
      // "latest loaded" cursor and both come back with the same message,
      // this is the safety net that stops it from rendering twice
      // regardless of what caused the overlap.
      const existingIds = new Set(prev.map((message) => message.id))
      const deduped = incoming.filter((message) => !existingIds.has(message.id))
      return [...prev, ...deduped]
    })
    if (wasNearBottom) scrollToBottom()
  }

  // Polling: every 3s while the tab is visible, paused via the Page
  // Visibility API when it isn't, resumed with an immediate query before
  // the interval restarts (requirement). messagesRef sidesteps setInterval's
  // stale-closure problem, reading the messages state variable directly
  // here would freeze it at whatever it was when this effect first ran.
  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | null = null

    const poll = async () => {
      const latest = messagesRef.current[messagesRef.current.length - 1]
      if (!latest) return
      const cursor: MessageCursor = {
        createdAt: latest.createdAt,
        id: latest.id
      }
      const result = await getNewCommunityMessages(retreatId, cursor)
      if (result.status === 'success') appendIncomingMessages(result.messages)
    }

    const stopPolling = () => {
      if (intervalId) clearInterval(intervalId)
      intervalId = null
    }
    // Idempotent: always clears any interval already running before
    // starting a new one. Confirmed directly that visibilitychange can
    // fire more than once for "now visible" without a "now hidden" in
    // between (a stray extra event, or this same handler still processing
    // a previous one), without this guard each such firing left its own
    // setInterval running forever, only the last one's id was still
    // reachable to ever clear.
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retreatId])

  const handleLoadMore = async () => {
    const oldest = messages[0]
    if (!oldest) return

    setIsLoadingMore(true)
    const container = containerRef.current
    const scrollHeightBefore = container?.scrollHeight ?? 0

    const result = await getCommunityMessages(retreatId, {
      createdAt: oldest.createdAt,
      id: oldest.id
    })
    setIsLoadingMore(false)

    if (result.status === 'error') {
      toast.error(result.message)
      return
    }

    setHasMore(result.hasMore)
    setMessages((prev) => {
      // Same id-dedup safety net as appendIncomingMessages: a poll landing
      // between this request starting and resolving could already have
      // appended one of these, prepending it again would duplicate it.
      const existingIds = new Set(prev.map((message) => message.id))
      const deduped = result.messages.filter(
        (message) => !existingIds.has(message.id)
      )
      return [...deduped, ...prev]
    })

    // Keeps whatever the user was already looking at in the same visual
    // spot: the newly prepended messages push it down by exactly the
    // height they add, compensating scrollTop by that same delta stops it
    // from appearing to jump.
    requestAnimationFrame(() => {
      if (container) {
        container.scrollTop += container.scrollHeight - scrollHeightBefore
      }
    })
  }

  const handleSent = (message: CommunityMessage) => {
    // Same id-dedup safety net as appendIncomingMessages: a poll tick that
    // started just before this send resolved could already have fetched
    // and appended this exact message by the time this callback runs.
    setMessages((prev) =>
      prev.some((existing) => existing.id === message.id)
        ? prev
        : [...prev, message]
    )
    scrollToBottom()
  }

  const confirmDeleteMessage = async () => {
    if (!deleteTarget) return
    const target = deleteTarget
    setDeleteTarget(null)

    const result = await deleteCommunityMessage(target.id)
    if (result.status === 'error') {
      toast.error(result.message)
      return
    }

    setMessages((prev) => prev.filter((message) => message.id !== target.id))
  }

  return (
    <CardWrapper
      title={
        <span className="flex items-center gap-2">
          <MessageCircle className="size-4" />
          Community
        </span>
      }
      className={fullHeight ? 'flex flex-1 flex-col' : undefined}
      contentClassName={fullHeight ? 'flex flex-1 flex-col min-h-0' : undefined}
    >
      <div className={cn('flex flex-col gap-4', fullHeight && 'flex-1 min-h-0')}>
        {hasMore && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-center"
            disabled={isLoadingMore}
            onClick={handleLoadMore}
          >
            {isLoadingMore ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Loading...
              </>
            ) : (
              'Load earlier messages'
            )}
          </Button>
        )}

        <div
          ref={containerRef}
          className={cn(
            'flex flex-col gap-4 overflow-y-auto',
            fullHeight ? 'flex-1 min-h-0' : 'max-h-[60vh] min-h-[300px]'
          )}
        >
          {messages.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No messages yet. Say hello!
            </p>
          ) : (
            messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                isOwnMessage={message.authorUserId === currentUserId}
                canDelete={isAdmin}
                onOpenPhoto={(target) => {
                  if (!target.photo) return
                  setOpenPhoto({
                    id: target.photo.id,
                    blobUrl: target.photo.blobUrl,
                    uploadedByUserId: target.authorUserId,
                    uploadedByName: target.authorName,
                    createdAt: target.createdAt
                  })
                }}
                onDeleteClick={() => setDeleteTarget(message)}
              />
            ))
          )}
        </div>

        <MessageComposer retreatId={retreatId} onSent={handleSent} />
      </div>

      <PhotoModal
        photo={openPhoto}
        onOpenChange={(open) => {
          if (!open) setOpenPhoto(null)
        }}
      />

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this message?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the message from{' '}
              {deleteTarget?.authorName}
              {deleteTarget?.photo ? ' and its photo' : ''}. This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteMessage}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </CardWrapper>
  )
}
