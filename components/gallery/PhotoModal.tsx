'use client'

import { Download } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { GalleryPhoto } from './PhotoGallery'

type PhotoModalProps = {
  photo: GalleryPhoto | null
  onOpenChange: (open: boolean) => void
}

// Full-size view, requirement: click/tap a photo opens a modal (not a new
// page), works on both desktop and mobile. DialogContent's own base
// classes already handle the responsive centering/sizing, no need to
// override them the way EventContentDialog.tsx does for its edge-to-edge
// cover, this is just an image with no bleed-to-edge requirement.
export const PhotoModal = ({ photo, onOpenChange }: PhotoModalProps) => {
  return (
    <Dialog open={photo !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        {photo && (
          <>
            <DialogHeader>
              <DialogTitle>Uploaded by {photo.uploadedByName}</DialogTitle>
            </DialogHeader>
            {/* Plain <img>, not next/image: Blob-hosted images are already
                handled this way everywhere else in the app (see
                EventCoverUpload.tsx's own comment on that), consistent
                here for the same reason. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.blobUrl}
              alt=""
              className="max-h-[70vh] w-full rounded-md object-contain"
            />
            <DialogFooter>
              <Button asChild variant="secondary">
                <a
                  href={photo.blobUrl}
                  download
                  target="_blank"
                  rel="noreferrer"
                >
                  <Download className="size-4" />
                  Download
                </a>
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
