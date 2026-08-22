'use client'

import { useState } from 'react'
import { User } from 'lucide-react'
import { cn } from '@/lib/utils'
import { AvatarUploadModal } from './AvatarUploadModal'

type AvatarButtonProps = {
  avatarUrl: string | null
  // 'default' (48px, DashboardHeader's own usage) or 'large' (96px, fixed:
  // see participant/profile/page.tsx, where the photo is meant to be the
  // more prominent element on that page specifically, not the two
  // dashboards). Not a dynamic stretch-to-match-sibling-height: confirmed
  // directly that align-self: stretch combined with aspect-ratio on a flex
  // row with no fixed container height produces unstable, runaway sizing
  // (the avatar rendered nearly full-viewport). A fixed size is simpler and
  // predictable regardless of how long the adjacent title/email text is.
  size?: 'default' | 'large'
}

// Owns the modal's open state itself: DashboardHeader.tsx is an async
// Server Component (it calls auth() directly), it can't hold client state,
// so this is the one client boundary in the header, self-contained.
export const AvatarButton = ({
  avatarUrl,
  size = 'default'
}: AvatarButtonProps) => {
  const [open, setOpen] = useState(false)
  const isLarge = size === 'large'

  return (
    <>
      <button
        type="button"
        aria-label="Change profile photo"
        onClick={() => setOpen(true)}
        className={cn(
          'flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-input bg-muted transition-opacity hover:opacity-80',
          isLarge ? 'size-24' : 'size-12'
        )}
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" className="size-full object-cover" />
        ) : (
          <User
            className={cn(
              'text-muted-foreground',
              isLarge ? 'size-10' : 'size-6'
            )}
          />
        )}
      </button>
      <AvatarUploadModal
        open={open}
        onOpenChange={setOpen}
        avatarUrl={avatarUrl}
      />
    </>
  )
}
