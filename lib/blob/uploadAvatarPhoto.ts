'use client'

import { upload } from '@vercel/blob/client'

type UploadAvatarPhotoResult =
  | { status: 'success'; url: string }
  | { status: 'error'; message: string }

// Unlike uploadGalleryPhoto.ts, no client-side type/size checks or HEIC
// handling here: the input is always the canvas-cropped output produced by
// AvatarUploadModal.tsx (a fixed 512x512 JPEG blob we generate ourselves),
// never a raw picked file. HEIC conversion already happened earlier, in the
// modal's file-selection step, before cropping. The server route
// (avatar-upload) still enforces type/size as the boundary that actually
// can't be bypassed.
export const uploadAvatarPhoto = async (
  file: File,
  onProgress?: (percentage: number) => void
): Promise<UploadAvatarPhotoResult> => {
  try {
    const blob = await upload(file.name, file, {
      access: 'public',
      handleUploadUrl: '/api/blob/avatar-upload',
      onUploadProgress: onProgress
        ? (event) => onProgress(event.percentage)
        : undefined
    })
    return { status: 'success', url: blob.url }
  } catch {
    return { status: 'error', message: 'Upload failed. Please try again.' }
  }
}
