'use client'

import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CommunityMessage } from '@/app/(protected)/community/types'

type MessageBubbleProps = {
  message: CommunityMessage
  isOwnMessage: boolean
  canDelete: boolean
  onOpenPhoto: (message: CommunityMessage) => void
  onDeleteClick: () => void
}

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

// Deferred to a client-only effect rather than computed directly during
// render: toLocaleTimeString() resolves against whatever timezone the
// process it runs in is set to, the dev server's isn't the same as a real
// visitor's browser (confirmed directly: server-rendered HTML produced a
// different string than the browser's own Europe/Madrid re-render),
// causing a hydration mismatch. Rendering nothing for the time until after
// mount means the server-rendered markup and the first client render agree
// (both empty), the correct local time fills in a moment later instead of
// fighting hydration.
const useFormattedTime = (iso: string) => {
  const [formatted, setFormatted] = useState<string | null>(null)

  useEffect(() => {
    // One of the few legitimate uses of setState directly in an effect
    // (the lint rule's own general advice not to do this doesn't apply):
    // this can't be computed during render, the whole point is that the
    // server and the first client render must NOT compute it, only a real
    // post-hydration effect guarantees that.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormatted(formatTime(iso))
  }, [iso])

  return formatted
}

export const MessageBubble = ({
  message,
  isOwnMessage,
  canDelete,
  onOpenPhoto,
  onDeleteClick
}: MessageBubbleProps) => {
  // A message with neither a photo nor content only exists via the
  // Gallery's ON DELETE SET NULL cascade (a photo-only message whose photo
  // was later deleted from the Gallery, see db/schema.ts's comment on
  // retreat_photos.photoId), sendCommunityMessage never allows creating one
  // this way. Surfaced as a small placeholder rather than an empty bubble.
  const photoWasRemoved = !message.photo && message.content === null
  const displayTime = useFormattedTime(message.createdAt)

  return (
    <div
      className={cn(
        'flex flex-col gap-1',
        isOwnMessage ? 'items-end' : 'items-start'
      )}
    >
      <div className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">
          {message.authorName}
        </span>
        {message.authorRole === 'admin' && (
          <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
            Admin
          </Badge>
        )}
        <span>{displayTime}</span>
      </div>

      <div
        className={cn(
          'group relative flex max-w-[80%] flex-col gap-2 rounded-lg border border-input px-3 py-2 text-sm',
          isOwnMessage ? 'bg-primary/10' : 'bg-muted/50'
        )}
      >
        {message.photo && (
          <button
            type="button"
            className="cursor-pointer"
            onClick={() => onOpenPhoto(message)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={message.photo.blobUrl}
              alt=""
              className="max-h-48 w-auto rounded-md object-contain"
            />
          </button>
        )}
        {photoWasRemoved && (
          <p className="text-xs text-muted-foreground italic">
            Photo removed
          </p>
        )}
        {message.content && (
          <p className="break-words whitespace-pre-wrap">{message.content}</p>
        )}

        {canDelete && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Delete message"
            className="absolute -top-2 -right-2 hidden border border-input bg-background group-hover:flex"
            onClick={onDeleteClick}
          >
            <Trash2 className="size-3" />
          </Button>
        )}
      </div>
    </div>
  )
}
