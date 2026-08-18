import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { auth } from '@/auth'
import { db } from '@/db'
import { participantProfiles, retreats } from '@/db/schema'

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
// HEIC/HEIF never reach here: converted to JPEG client-side before upload
// (see lib/blob/uploadGalleryPhoto.ts), sharp's precompiled binaries on
// Vercel don't support HEIC, and converting server-side would mean the
// file passes through the backend, defeating the point of a direct-to-Blob
// upload.
const ALLOWED_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp']

type GalleryUploadPayload = {
  retreatId: string
}

// Separate from app/api/blob/upload/route.ts (event content, admin-only) on
// purpose: this one authorizes participants too, loosening the existing
// route's admin-only check would open it up for uploads it was never meant
// to accept. clientPayload carries which retreat this upload is for, the
// only way onBeforeGenerateToken can know that ahead of the upload, and is
// verified here, never trusted as-is: a participant can only upload to
// their own retreat, an admin to any retreat that actually exists.
export const POST = async (request: Request): Promise<NextResponse> => {
  const body = (await request.json()) as HandleUploadBody

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        const session = await auth()
        if (!session?.user?.id) {
          throw new Error('Not authorized.')
        }

        let retreatId: string | undefined
        try {
          retreatId = clientPayload
            ? (JSON.parse(clientPayload) as GalleryUploadPayload).retreatId
            : undefined
        } catch {
          throw new Error('Invalid upload request.')
        }
        if (!retreatId) {
          throw new Error('Invalid upload request.')
        }

        if (session.user.role === 'participant') {
          const [profile] = await db
            .select({ retreatId: participantProfiles.retreatId })
            .from(participantProfiles)
            .where(eq(participantProfiles.userId, session.user.id))
            .limit(1)

          if (!profile || profile.retreatId !== retreatId) {
            throw new Error('Not authorized.')
          }
        } else {
          const [retreat] = await db
            .select({ id: retreats.id })
            .from(retreats)
            .where(eq(retreats.id, retreatId))
            .limit(1)

          if (!retreat) {
            throw new Error('Retreat not found.')
          }
        }

        return {
          allowedContentTypes: ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          // Same reasoning as app/api/blob/upload/route.ts: two uploads
          // sharing a filename (e.g. two participants both uploading
          // "IMG_0001.jpg", a very likely collision for camera photos)
          // would otherwise overwrite each other, allowOverwrite also
          // defaults to false.
          addRandomSuffix: true
        }
      }
      // No onUploadCompleted, same reasoning as the event-content upload
      // route: it's a webhook Vercel calls from outside, unreliable on
      // localhost during development. The retreat_photos row is created by
      // an explicit Server Action instead (confirmPhotoUpload, see
      // app/(protected)/gallery/actions.ts), called once the client has the
      // uploaded URL in hand.
    })

    return NextResponse.json(jsonResponse)
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed.' },
      { status: 400 }
    )
  }
}
