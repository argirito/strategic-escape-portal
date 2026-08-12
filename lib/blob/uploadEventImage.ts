'use client'

import { upload } from '@vercel/blob/client'

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const ALLOWED_TYPES_LABEL = 'JPG, PNG, or WEBP'

type UploadEventImageResult =
  | { status: 'success'; url: string }
  | { status: 'error'; message: string }

// Shared by both upload surfaces (the cover dropzone and Tiptap's insert-image
// command, see EventCoverUpload.tsx and EventContentEditor.tsx): same
// validation, same upload call, same 5MB/type limits, only where the
// resulting URL ends up differs. Client-side checks here are for immediate
// feedback only, app/api/blob/upload/route.ts enforces the same limits
// server-side, that's the one that actually can't be bypassed.
export const uploadEventImage = async (
  file: File
): Promise<UploadEventImageResult> => {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { status: 'error', message: `Only ${ALLOWED_TYPES_LABEL} images are allowed.` }
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return { status: 'error', message: 'Image must be 5MB or smaller.' }
  }

  try {
    const blob = await upload(file.name, file, {
      access: 'public',
      handleUploadUrl: '/api/blob/upload'
    })
    return { status: 'success', url: blob.url }
  } catch {
    return { status: 'error', message: 'Upload failed. Please try again.' }
  }
}
