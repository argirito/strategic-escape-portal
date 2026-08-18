import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { NextResponse } from 'next/server'
import { auth } from '@/auth'

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const ALLOWED_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp']

// Not covered by proxy.ts's matcher (API routes aren't page navigations, a
// redirect response wouldn't make sense to a fetch() caller), and not
// wrapped by any Server Component layout either, this route is its own
// first and only line of defense. Same reasoning as every layout.tsx's own
// "independent of proxy.ts" comment elsewhere in this project: never assume
// another layer already covers this.
export const POST = async (request: Request): Promise<NextResponse> => {
  const body = (await request.json()) as HandleUploadBody

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const session = await auth()
        if (!session?.user || session.user.role !== 'admin') {
          throw new Error('Not authorized.')
        }

        return {
          allowedContentTypes: ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          // Defaults to false in @vercel/blob: two uploads sharing a
          // filename (e.g. two admins both uploading "cover.jpg") would
          // otherwise collide, since allowOverwrite also defaults to false.
          addRandomSuffix: true
        }
      }
      // No onUploadCompleted: nothing to persist here, the Markdown content
      // of description (and events.imageUrl) is the only source of truth
      // for which blob URLs are in use, see lib/blob/extractBlobUrls.ts.
    })

    return NextResponse.json(jsonResponse)
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed.' },
      { status: 400 }
    )
  }
}
