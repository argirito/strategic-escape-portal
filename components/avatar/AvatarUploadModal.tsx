'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Cropper, { type Area } from 'react-easy-crop'
import { Loader2, Trash2, User } from 'lucide-react'
import { toast } from 'sonner'
import { convertHeicToJpegIfNeeded } from '@/lib/blob/uploadGalleryPhoto'
import { uploadAvatarPhoto } from '@/lib/blob/uploadAvatarPhoto'
import { removeAvatar, saveAvatar } from '@/app/(protected)/avatar/actions'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { cropImageToBlob } from './cropImageToBlob'

type AvatarUploadModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  avatarUrl: string | null
}

// Two steps, not a single form: 'idle' shows the current avatar plus
// choose/remove actions, 'cropping' takes over once a file is picked and
// (if it was HEIC) already converted to JPEG. isBusy covers every async
// step (HEIC conversion, upload, save, remove) with one shared spinner
// state, same pattern MessageComposer.tsx uses for its own busy states.
export const AvatarUploadModal = ({
  open,
  onOpenChange,
  avatarUrl
}: AvatarUploadModalProps) => {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  const resetCropState = () => {
    if (imageSrc) URL.revokeObjectURL(imageSrc)
    setImageSrc(null)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!isBusy) {
      if (!nextOpen) resetCropState()
      onOpenChange(nextOpen)
    }
  }

  const handleFileInputChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    // Single file, files?.[0] extraction: same reasoning as
    // MessageComposer.tsx's own handleFileInputChange, this input isn't
    // multiple, so the live-FileList reset bug doesn't apply here.
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setIsBusy(true)
    try {
      const converted = await convertHeicToJpegIfNeeded(file)
      setImageSrc(URL.createObjectURL(converted))
    } catch {
      toast.error(`Could not convert ${file.name} from HEIC. Try a different photo format.`)
    } finally {
      setIsBusy(false)
    }
  }

  const handleSave = async () => {
    if (!imageSrc || !croppedAreaPixels) return

    setIsBusy(true)
    try {
      const blob = await cropImageToBlob(imageSrc, croppedAreaPixels)
      const file = new File([blob], 'avatar.jpg', { type: 'image/jpeg' })

      const uploadResult = await uploadAvatarPhoto(file)
      if (uploadResult.status === 'error') {
        toast.error(uploadResult.message)
        return
      }

      const saveResult = await saveAvatar(uploadResult.url)
      if (saveResult.status === 'error') {
        toast.error(saveResult.message)
        return
      }

      toast.success('Profile photo updated.')
      resetCropState()
      onOpenChange(false)
      router.refresh()
    } catch {
      toast.error('Could not process that image. Try a different photo.')
    } finally {
      setIsBusy(false)
    }
  }

  const handleRemove = async () => {
    setIsBusy(true)
    const result = await removeAvatar()
    setIsBusy(false)

    if (result.status === 'error') {
      toast.error(result.message)
      return
    }

    toast.success('Profile photo removed.')
    onOpenChange(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Profile photo</DialogTitle>
        </DialogHeader>

        {imageSrc ? (
          <div className="flex flex-col gap-4">
            <div className="relative h-64 w-full overflow-hidden rounded-md bg-muted">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_area, areaPixels) =>
                  setCroppedAreaPixels(areaPixels)
                }
              />
            </div>
            <input
              type="range"
              min={1}
              max={3}
              step={0.1}
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              aria-label="Zoom"
              disabled={isBusy}
              className="w-full"
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isBusy}
                onClick={resetCropState}
              >
                Choose a different photo
              </Button>
              <Button type="button" disabled={isBusy} onClick={handleSave}>
                {isBusy ? <Loader2 className="size-4 animate-spin" /> : 'Save'}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="flex size-24 items-center justify-center overflow-hidden rounded-full border border-input bg-muted">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <User className="size-10 text-muted-foreground" />
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              className="hidden"
              onChange={handleFileInputChange}
            />
            <div className="flex gap-2">
              <Button
                type="button"
                disabled={isBusy}
                onClick={() => fileInputRef.current?.click()}
              >
                {isBusy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  'Choose photo'
                )}
              </Button>
              {avatarUrl && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isBusy}
                  onClick={handleRemove}
                >
                  <Trash2 className="size-4" />
                  Remove photo
                </Button>
              )}
            </div>
            <DialogClose asChild>
              <Button type="button" variant="ghost" disabled={isBusy}>
                Done
              </Button>
            </DialogClose>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
