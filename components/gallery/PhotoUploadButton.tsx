'use client'

import { useRef, useState } from 'react'
import { ImagePlus, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { uploadGalleryPhoto } from '@/lib/blob/uploadGalleryPhoto'
import { confirmPhotoUpload } from '@/app/(protected)/gallery/actions'
import { Button } from '@/components/ui/button'

type PhotoUploadButtonProps = {
  retreatId: string
  onUploaded: () => void
  // 'default' (admin, and desktop participant): the usual labeled button.
  // 'fab': icon-only, circular, fixed bottom-right, per direct feedback
  // that a labeled button sitting inside the card header looked out of
  // place on mobile once the gallery itself went full-screen. The caller
  // decides which one is actually visible at which breakpoint (see
  // PhotoGallery.tsx), this prop only controls this button's own look.
  variant?: 'default' | 'fab'
}

type UploadProgress = {
  total: number
  completed: number
}

// Sequential, not Promise.all: keeps "completed" a simple, honest count
// (parallel completion order isn't deterministic) and avoids firing many
// simultaneous uploads from one multi-select. Each file is independent:
// HEIC conversion (inside uploadGalleryPhoto) and the upload itself share
// one progress indicator, per the spec, no separate "converting" state.
// One file failing (conversion, validation, or upload) never stops the
// rest of the batch, requirement 4's "IF the upload fails" is read as
// per-file, not all-or-nothing.
export const PhotoUploadButton = ({
  retreatId,
  onUploaded,
  variant = 'default'
}: PhotoUploadButtonProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<UploadProgress | null>(null)

  const handleFiles = async (fileArray: File[]) => {
    setProgress({ total: fileArray.length, completed: 0 })

    let successCount = 0
    for (const file of fileArray) {
      const uploadResult = await uploadGalleryPhoto(file, retreatId)

      if (uploadResult.status === 'success') {
        const confirmResult = await confirmPhotoUpload(
          uploadResult.url,
          retreatId
        )
        if (confirmResult.status === 'success') {
          successCount += 1
        } else {
          toast.error(`${file.name}: ${confirmResult.message}`)
        }
      } else {
        toast.error(`${file.name}: ${uploadResult.message}`)
      }

      setProgress((prev) =>
        prev ? { ...prev, completed: prev.completed + 1 } : prev
      )
    }

    setProgress(null)
    if (successCount > 0) {
      toast.success(
        `${successCount} photo${successCount === 1 ? '' : 's'} uploaded.`
      )
      onUploaded()
    }
  }

  const handleFileInputChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    // Array.from copies the files out of the live FileList before it's
    // reset below. input.files is a live reference, not a snapshot,
    // resetting input.value clears the very same FileList object this
    // already points to (confirmed directly, not assumed: capturing it
    // first and checking its .length after the reset shows 0), not just
    // the input's own property. A single <input>.files?.[0] extraction
    // (see EventCoverUpload.tsx's own handleFileInputChange) sidesteps this
    // by pulling the one File out immediately, same idea here, generalized
    // to every selected file.
    const fileArray = event.target.files ? Array.from(event.target.files) : []
    // Reset immediately so selecting the same file(s) again still fires
    // onChange.
    event.target.value = ''
    if (fileArray.length > 0) handleFiles(fileArray)
  }

  const isUploading = progress !== null
  const isFab = variant === 'fab'

  return (
    <>
      <Button
        type="button"
        size={isFab ? 'icon' : 'default'}
        aria-label={isFab ? 'Add photos' : undefined}
        disabled={isUploading}
        onClick={() => fileInputRef.current?.click()}
        className={
          isFab
            ? 'fixed right-4 bottom-20 z-40 size-14 rounded-full md:hidden'
            : undefined
        }
      >
        {isUploading ? (
          isFab ? (
            <Loader2 className="size-6 animate-spin" />
          ) : (
            <>
              <Loader2 className="size-4 animate-spin" />
              Uploading {progress.completed}/{progress.total}...
            </>
          )
        ) : isFab ? (
          <ImagePlus className="size-6" />
        ) : (
          <>
            <ImagePlus className="size-4" />
            Add photos
          </>
        )}
      </Button>
      {/* No capture attribute: leaves the OS's own choice between camera
          and photo library intact, matching "selector de archivos/cámara"
          as two options, not one forced. */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        multiple
        className="hidden"
        onChange={handleFileInputChange}
      />
    </>
  )
}
