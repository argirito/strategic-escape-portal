'use client'

import { useRef, useState } from 'react'
import { ImagePlus, Loader2, Send, X } from 'lucide-react'
import { toast } from 'sonner'
import {
  convertHeicToJpegIfNeeded,
  isHeic,
  uploadGalleryPhoto
} from '@/lib/blob/uploadGalleryPhoto'
import { sendCommunityMessage } from '@/app/(protected)/community/actions'
import { CommunityMessage } from '@/app/(protected)/community/types'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

const MAX_CONTENT_LENGTH = 500

type MessageComposerProps = {
  retreatId: string
  onSent: (message: CommunityMessage) => void
}

export const MessageComposer = ({ retreatId, onSent }: MessageComposerProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [content, setContent] = useState('')
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [isPreparingPreview, setIsPreparingPreview] = useState(false)

  const clearPendingFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPendingFile(null)
    setPreviewUrl(null)
  }

  const handleFileInputChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    // Single file, no live FileList capture: this input isn't multiple, so
    // the live-reference bug fixed in PhotoUploadButton.tsx (capturing the
    // whole FileList before resetting .value, which clears it in place)
    // doesn't apply here, files?.[0] pulls the one File out immediately
    // regardless.
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    clearPendingFile()

    // Converted here already, not left for handleSubmit: an <img> pointed
    // at a raw HEIC blob URL renders broken in every browser except
    // Safari (confirmed directly), the thumbnail below needs a File
    // that's already JPEG by the time its object URL is created.
    if (isHeic(file)) {
      setIsPreparingPreview(true)
      try {
        const converted = await convertHeicToJpegIfNeeded(file)
        setPendingFile(converted)
        setPreviewUrl(URL.createObjectURL(converted))
      } catch {
        toast.error(`Could not convert ${file.name} from HEIC. Try a different photo format.`)
      } finally {
        setIsPreparingPreview(false)
      }
      return
    }

    setPendingFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const isBusy = uploadProgress !== null || isSending || isPreparingPreview

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = content.trim()
    if (!trimmed && !pendingFile) return

    let blobUrl: string | null = null

    if (pendingFile) {
      setUploadProgress(0)
      const result = await uploadGalleryPhoto(
        pendingFile,
        retreatId,
        setUploadProgress
      )
      setUploadProgress(null)

      if (result.status === 'error') {
        toast.error(result.message)
        return
      }
      blobUrl = result.url
    }

    setIsSending(true)
    const result = await sendCommunityMessage({
      content: trimmed,
      blobUrl,
      requestedRetreatId: retreatId
    })
    setIsSending(false)

    if (result.status === 'error') {
      toast.error(result.message)
      return
    }

    onSent(result.message)
    setContent('')
    clearPendingFile()
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 border-t border-input pt-3"
    >
      {previewUrl && (
        <div className="relative w-fit">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt=""
            className="h-20 w-20 rounded-md border border-input object-cover"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Remove photo"
            className="absolute -top-2 -right-2 border border-input bg-background"
            disabled={isBusy}
            onClick={clearPendingFile}
          >
            <X className="size-3" />
          </Button>
        </div>
      )}

      <div className="flex items-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Attach a photo"
          disabled={isBusy}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus className="size-4" />
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          className="hidden"
          onChange={handleFileInputChange}
        />

        <Textarea
          value={content}
          onChange={(event) =>
            setContent(event.target.value.slice(0, MAX_CONTENT_LENGTH))
          }
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              event.currentTarget.form?.requestSubmit()
            }
          }}
          placeholder="Write a message..."
          rows={1}
          maxLength={MAX_CONTENT_LENGTH}
          disabled={isBusy}
          className="min-h-9 flex-1 resize-none py-1.5"
        />

        <Button
          type="submit"
          size="icon"
          aria-label="Send message"
          disabled={isBusy || (!content.trim() && !pendingFile)}
        >
          {isBusy ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
        </Button>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {uploadProgress !== null ? `Uploading photo... ${uploadProgress}%` : ''}
        </span>
        <span>
          {content.length}/{MAX_CONTENT_LENGTH}
        </span>
      </div>
    </form>
  )
}
