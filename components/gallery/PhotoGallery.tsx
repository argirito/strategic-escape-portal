'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Images, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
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
import { deletePhoto } from '@/app/(protected)/gallery/actions'
import { PhotoUploadButton } from './PhotoUploadButton'
import { PhotoModal } from './PhotoModal'

export type GalleryPhoto = {
  id: string
  blobUrl: string
  uploadedByUserId: string
  uploadedByName: string
  createdAt: string
}

export type GalleryDayGroup = {
  day: string
  photos: GalleryPhoto[]
}

type PhotoGalleryProps = {
  retreatId: string
  days: GalleryDayGroup[]
  currentUserId: string
  isAdmin: boolean
}

// days is a plain prop, not seeded into useState: router.refresh() below
// re-renders the Server Component page that fetched it with fresh data
// without a full remount, a useState copy wouldn't pick that up, same
// reasoning as ItineraryWizard.tsx's own initial* props.
export const PhotoGallery = ({
  retreatId,
  days,
  currentUserId,
  isAdmin
}: PhotoGalleryProps) => {
  const router = useRouter()
  const [openPhoto, setOpenPhoto] = useState<GalleryPhoto | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<GalleryPhoto | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const confirmDelete = async () => {
    if (!deleteTarget) return

    const photo = deleteTarget
    setDeleteTarget(null)
    setDeletingId(photo.id)
    const result = await deletePhoto(photo.id)
    setDeletingId(null)

    if (result.status === 'error') {
      toast.error(result.message)
      return
    }

    if (openPhoto?.id === photo.id) setOpenPhoto(null)
    router.refresh()
  }

  return (
    <CardWrapper
      title={
        <span className="flex items-center gap-2">
          <Images className="size-4" />
          Photo gallery
        </span>
      }
    >
      <div className="flex flex-col gap-6">
        <div className="flex justify-end">
          <PhotoUploadButton
            retreatId={retreatId}
            onUploaded={() => router.refresh()}
          />
        </div>

        {days.length === 0 ? (
          <p className="text-sm text-muted-foreground">No photos yet.</p>
        ) : (
          days.map((group) => (
            <div key={group.day} className="flex flex-col gap-3">
              <h3 className="text-sm font-medium text-muted-foreground">
                {group.day}
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {group.photos.map((photo) => {
                  const canDelete =
                    isAdmin || photo.uploadedByUserId === currentUserId

                  return (
                    <div
                      key={photo.id}
                      className="relative aspect-square overflow-hidden rounded-md border border-input"
                    >
                      <button
                        type="button"
                        className="block h-full w-full cursor-pointer"
                        onClick={() => setOpenPhoto(photo)}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.blobUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      </button>
                      <p className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-black/50 px-2 py-1 text-xs text-white">
                        {photo.uploadedByName}
                      </p>
                      {canDelete && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete photo uploaded by ${photo.uploadedByName}`}
                          disabled={deletingId === photo.id}
                          className="absolute top-1 right-1 bg-background/80 hover:bg-background"
                          onClick={(event) => {
                            event.stopPropagation()
                            setDeleteTarget(photo)
                          }}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))
        )}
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
            <AlertDialogTitle>Delete this photo?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the photo uploaded by{' '}
              {deleteTarget?.uploadedByName}. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </CardWrapper>
  )
}
