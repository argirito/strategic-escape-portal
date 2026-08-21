'use client'

import { useState } from 'react'
import { User } from 'lucide-react'
import { AvatarUploadModal } from './AvatarUploadModal'

type AvatarButtonProps = {
  avatarUrl: string | null
}

// Owns the modal's open state itself: DashboardHeader.tsx is an async
// Server Component (it calls auth() directly), it can't hold client state,
// so this is the one client boundary in the header, self-contained.
export const AvatarButton = ({ avatarUrl }: AvatarButtonProps) => {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        aria-label="Change profile photo"
        onClick={() => setOpen(true)}
        className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-input bg-muted transition-opacity hover:opacity-80"
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" className="size-full object-cover" />
        ) : (
          <User className="size-6 text-muted-foreground" />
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
