import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { NextResponse } from 'next/server'
import { auth } from '@/auth'

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
// HEIC/HEIF never reach here: converted to JPEG client-side before the crop
// step (see AvatarUploadModal.tsx), same reasoning as gallery-upload/route.ts.
const ALLOWED_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp']

// Separate from gallery-upload/route.ts on purpose: this one has no retreat
// concept at all, every upload here is the authenticated user's own avatar,
// there's nothing to verify beyond "is someone logged in", unlike Gallery's
// clientPayload-carried retreatId check.
export const POST = async (request: Request): Promise<NextResponse> => {
  const body = (await request.json()) as HandleUploadBody

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const session = await auth()
        if (!session?.user?.id) {
          throw new Error('Not authorized.')
        }

        return {
          allowedContentTypes: ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: true
        }
      }
      // No onUploadCompleted, same reasoning as the other blob upload
      // routes: it's a webhook Vercel calls from outside, unreliable on
      // localhost during development. users.image is updated by an
      // explicit Server Action instead (saveAvatar, see
      // app/(protected)/avatar/actions.ts), called once the client has the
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
