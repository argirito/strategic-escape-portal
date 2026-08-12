'use client'

import { useRef, useState } from 'react'
import { ImagePlus, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { uploadEventImage } from '@/lib/blob/uploadEventImage'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type EventCoverUploadProps = {
  value: string
  onChange: (url: string) => void
}

// Plain <img>, not next/image: the cover, the content editor's inserted
// images, and the read-only render component's images are all
// Vercel-Blob-hosted and need to look/behave consistently across all three
// surfaces. next/image would need images.remotePatterns configured for the
// Blob hostname, and Tiptap's own editable image nodes render as plain
// <img> regardless (ProseMirror-controlled DOM, not swappable without real
// complexity), so plain <img> everywhere is the simplest consistent choice.
export const EventCoverUpload = ({ value, onChange }: EventCoverUploadProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isDraggingOver, setIsDraggingOver] = useState(false)

  const handleFile = async (file: File) => {
    setIsUploading(true)
    const result = await uploadEventImage(file)
    setIsUploading(false)

    if (result.status === 'error') {
      toast.error(result.message)
      return
    }

    onChange(result.url)
  }

  const handleFileInputChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0]
    // Reset immediately so selecting the same file again still fires onChange.
    event.target.value = ''
    if (file) handleFile(file)
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDraggingOver(false)
    const file = event.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }

  const fileInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      className="hidden"
      onChange={handleFileInputChange}
    />
  )

  if (value) {
    return (
      <div className="relative overflow-hidden rounded-md border border-input">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={value}
          alt="Event cover"
          className="h-40 w-full object-cover"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="absolute right-2 bottom-2 bg-background/90"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
        >
          Replace
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Remove cover image"
          className="absolute top-2 right-2 bg-background/90"
          disabled={isUploading}
          onClick={() => onChange('')}
        >
          <X className="size-4" />
        </Button>
        {fileInput}
      </div>
    )
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => fileInputRef.current?.click()}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          fileInputRef.current?.click()
        }
      }}
      onDragOver={(event) => {
        event.preventDefault()
        setIsDraggingOver(true)
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={handleDrop}
      className={cn(
        'flex h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-input text-sm text-muted-foreground transition-colors',
        isDraggingOver && 'border-primary bg-muted/50'
      )}
    >
      {isUploading ? (
        <Loader2 className="size-5 animate-spin" />
      ) : (
        <>
          <ImagePlus className="size-5" />
          <span>Drag & drop an image, or click to select</span>
        </>
      )}
      {fileInput}
    </div>
  )
}
