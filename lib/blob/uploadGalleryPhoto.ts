'use client'

import { upload } from '@vercel/blob/client'

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const ALLOWED_TYPES_LABEL = 'JPG, PNG, or WEBP'
const HEIC_TYPES = ['image/heic', 'image/heif']
const HEIC_EXTENSION_PATTERN = /\.hei[cf]$/i

type UploadGalleryPhotoResult =
  | { status: 'success'; url: string }
  | { status: 'error'; message: string }

const isHeic = (file: File): boolean =>
  HEIC_TYPES.includes(file.type) || HEIC_EXTENSION_PATTERN.test(file.name)

// iPhones capture in HEIC by default, and the spec for this feature
// explicitly includes the camera as an upload source, so HEIC has to work
// even though it's not one of the formats Blob storage accepts here.
// Converting server-side isn't an option: sharp's precompiled binaries on
// Vercel don't support HEIC (needs libvips built against the
// patent-encumbered libheif), and the file never passes through the
// backend at all in this direct-to-Blob upload flow, there's no server
// step to intercept it at even if sharp could. Converted client-side
// instead, before the upload call, so the file that actually reaches Blob
// storage is always a JPEG.
const convertHeicToJpeg = async (file: File): Promise<File> => {
  const heic2any = (await import('heic2any')).default
  const converted = await heic2any({
    blob: file,
    toType: 'image/jpeg',
    quality: 0.85
  })
  // multiple isn't passed, heic2any always resolves a single Blob in that
  // case, the Blob[] branch of its return type doesn't apply here.
  const blob = Array.isArray(converted) ? converted[0] : converted
  return new File(
    [blob],
    file.name.replace(HEIC_EXTENSION_PATTERN, '.jpg'),
    { type: 'image/jpeg' }
  )
}

// Shared by every gallery upload trigger. Client-side checks here are for
// immediate feedback only, app/api/blob/gallery-upload/route.ts enforces
// the same type/size limits server-side, that's the one that actually
// can't be bypassed.
export const uploadGalleryPhoto = async (
  file: File,
  retreatId: string,
  onProgress?: (percentage: number) => void
): Promise<UploadGalleryPhotoResult> => {
  let uploadFile = file

  if (isHeic(file)) {
    try {
      uploadFile = await convertHeicToJpeg(file)
    } catch {
      return {
        status: 'error',
        message: `Could not convert ${file.name} from HEIC. Try a different photo format.`
      }
    }
  }

  if (!ALLOWED_TYPES.includes(uploadFile.type)) {
    return {
      status: 'error',
      message: `Only ${ALLOWED_TYPES_LABEL} images are allowed.`
    }
  }

  if (uploadFile.size > MAX_UPLOAD_BYTES) {
    return { status: 'error', message: 'Image must be 5MB or smaller.' }
  }

  try {
    const blob = await upload(uploadFile.name, uploadFile, {
      access: 'public',
      handleUploadUrl: '/api/blob/gallery-upload',
      clientPayload: JSON.stringify({ retreatId }),
      onUploadProgress: onProgress
        ? (event) => onProgress(event.percentage)
        : undefined
    })
    return { status: 'success', url: blob.url }
  } catch {
    return { status: 'error', message: 'Upload failed. Please try again.' }
  }
}
