'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  createAnnouncement,
  type AnnouncementListItem
} from '@/app/(protected)/announcements/actions'

const MAX_TITLE_LENGTH = 200
const MAX_BODY_LENGTH = 2000

// Deferred to a post-mount effect, not computed directly during render:
// same hydration mismatch already found and fixed in MessageBubble.tsx
// (toLocaleString() resolves against the process timezone, which differs
// between the dev server and a real browser).
const useFormattedDate = (iso: string) => {
  const [formatted, setFormatted] = useState<string | null>(null)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormatted(new Date(iso).toLocaleString())
  }, [iso])

  return formatted
}

const AnnouncementHistoryItem = ({ item }: { item: AnnouncementListItem }) => {
  const formattedDate = useFormattedDate(item.createdAt)

  return (
    <div className="rounded-md border border-input p-3">
      <p className="font-medium">{item.title}</p>
      <p className="text-sm whitespace-pre-wrap text-muted-foreground">
        {item.body}
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        {item.authorName} · {formattedDate}
      </p>
    </div>
  )
}

type AnnouncementManagerProps = {
  retreatId: string
  initialAnnouncements: AnnouncementListItem[]
}

// initialAnnouncements is a plain prop, not seeded into useState: same
// reasoning as PhotoGallery.tsx's own days prop, router.refresh() below
// re-renders the Server Component page with fresh data without a full
// remount, a useState copy wouldn't pick that up.
export const AnnouncementManager = ({
  retreatId,
  initialAnnouncements
}: AnnouncementManagerProps) => {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    startTransition(async () => {
      const result = await createAnnouncement({
        title,
        body,
        requestedRetreatId: retreatId
      })
      if (result.status === 'error') {
        toast.error(result.message)
        return
      }
      setTitle('')
      setBody('')
      toast.success('Announcement sent.')
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <CardWrapper title="New announcement">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="announcement-title">Title</Label>
            <Input
              id="announcement-title"
              value={title}
              maxLength={MAX_TITLE_LENGTH}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="announcement-body">Body</Label>
            <Textarea
              id="announcement-body"
              value={body}
              maxLength={MAX_BODY_LENGTH}
              onChange={(event) => setBody(event.target.value)}
            />
          </div>
          <Button
            type="submit"
            className="self-start"
            disabled={isPending || !title.trim() || !body.trim()}
          >
            {isPending ? 'Sending...' : 'Send announcement'}
          </Button>
        </form>
      </CardWrapper>

      <CardWrapper title="History">
        {initialAnnouncements.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No announcements yet.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {initialAnnouncements.map((item) => (
              <AnnouncementHistoryItem key={item.id} item={item} />
            ))}
          </div>
        )}
      </CardWrapper>
    </div>
  )
}
