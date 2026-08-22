'use client'

import { useState } from 'react'
import { User } from 'lucide-react'
import { cn } from '@/lib/utils'
import { AvatarUploadModal } from './AvatarUploadModal'

type AvatarButtonProps = {
  avatarUrl: string | null
  // 'default' (48px, DashboardHeader's own usage) or 'large' (stretches to
  // match the height of a flex sibling, e.g. a title+subtitle block, see
  // participant/profile/page.tsx where the photo is meant to be the more
  // prominent element on that page specifically, not the two dashboards).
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
          isLarge ? 'aspect-square self-stretch' : 'size-12'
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
