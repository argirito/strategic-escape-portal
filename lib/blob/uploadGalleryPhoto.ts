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

export const isHeic = (file: File): boolean =>
  HEIC_TYPES.includes(file.type) || HEIC_EXTENSION_PATTERN.test(file.name)

// libheif-js has no shipped types for this wrapper API (only the raw,
// auto-generated low-level WASM bindings), this is the minimal shape
// actually used below, confirmed directly against the library's source.
type HeifImage = {
  get_width: () => number
  get_height: () => number
  display: (
    imageData: ImageData,
    callback: (result: ImageData | null) => void
  ) => void
  free: () => void
}
type LibheifModule = {
  HeifDecoder: new () => { decode: (buffer: ArrayBuffer) => HeifImage[] }
}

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
//
// Uses libheif-js, not the more commonly recommended heic2any: heic2any
// bundles a libheif WASM build frozen in 2023 and hasn't been updated
// since, confirmed directly that it fails ("Could not parse HEIF file",
// Invalid_input) on a real photo straight off an iPhone 16 Pro. libheif-js
// wraps a build that's kept in sync with real libheif releases (last
// published mid-2025) and decoded the same file without issue.
const convertHeicToJpeg = async (file: File): Promise<File> => {
  const mod = await import('libheif-js/wasm-bundle')
  // Interop shape isn't guaranteed for this CJS-only bundle (no
  // __esModule marker), the named export lands directly on the module in
  // some bundling setups and under .default in others, this covers both.
  const libheif = ('HeifDecoder' in mod
    ? mod
    : (mod as unknown as { default: LibheifModule }).default) as LibheifModule

  const buffer = await file.arrayBuffer()
  const decoder = new libheif.HeifDecoder()
  const image = decoder.decode(buffer)[0]
  if (!image) {
    throw new Error('No image found in HEIC file')
  }

  const width = image.get_width()
  const height = image.get_height()
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Canvas is not supported in this browser')
  }
  const imageData = context.createImageData(width, height)

  await new Promise<void>((resolve, reject) => {
    image.display(imageData, (result) => {
      // Releases the WASM-side decoded image, this class does not get
      // cleaned up by JS garbage collection on its own (embind-bound
      // handle), leaving it out would leak WASM heap memory across an
      // admin/participant uploading many HEIC photos in one sitting.
      image.free()
      if (!result) reject(new Error('HEIF decoding failed'))
      else resolve()
    })
  })
  context.putImageData(imageData, 0, 0)

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.85)
  )
  if (!blob) {
    throw new Error('JPEG encoding failed')
  }

  return new File(
    [blob],
    file.name.replace(HEIC_EXTENSION_PATTERN, '.jpg'),
    { type: 'image/jpeg' }
  )
}

// Exported so a caller can convert eagerly at file-selection time, ahead
// of the actual upload, MessageComposer.tsx needs this for its own
// pre-send preview thumbnail: an <img> pointed at a raw HEIC blob URL
// renders broken in every browser except Safari, only a File that's
// already JPEG by the time the object URL is created will preview
// correctly.
export const convertHeicToJpegIfNeeded = (file: File): Promise<File> =>
  isHeic(file) ? convertHeicToJpeg(file) : Promise.resolve(file)

// Shared by every gallery upload trigger. Client-side checks here are for
// immediate feedback only, app/api/blob/gallery-upload/route.ts enforces
// the same type/size limits server-side, that's the one that actually
// can't be bypassed.
export const uploadGalleryPhoto = async (
  file: File,
  retreatId: string,
  onProgress?: (percentage: number) => void
): Promise<UploadGalleryPhotoResult> => {
  let uploadFile: File
  try {
    uploadFile = await convertHeicToJpegIfNeeded(file)
  } catch {
    return {
      status: 'error',
      message: `Could not convert ${file.name} from HEIC. Try a different photo format.`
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
