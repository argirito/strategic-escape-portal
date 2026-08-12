// Matches Vercel Blob's public URL hostname pattern
// (https://<store-id>.public.blob.vercel-storage.com/...) rather than a
// hardcoded store id, so this keeps working if the store is ever recreated.
const BLOB_HOSTNAME_SUFFIX = '.public.blob.vercel-storage.com'

// Markdown image syntax is the only place a Blob URL can appear in
// description content, see the schema comment on events.description: no
// separate table tracks embedded images, the Markdown itself is the source
// of truth for which blob URLs are in use.
const MARKDOWN_IMAGE_PATTERN = /!\[[^\]]*\]\(([^)]+)\)/g

export const isBlobUrl = (url: string): boolean => {
  try {
    return new URL(url).hostname.endsWith(BLOB_HOSTNAME_SUFFIX)
  } catch {
    return false
  }
}

export const extractBlobUrls = (markdown: string): string[] => {
  const urls: string[] = []

  for (const match of markdown.matchAll(MARKDOWN_IMAGE_PATTERN)) {
    const url = match[1]
    if (isBlobUrl(url)) {
      urls.push(url)
    }
  }

  return urls
}

// Every markdown image, not filtered to Blob-hosted ones: requirement 7's
// limit of 3 is about how many images the admin has inserted, independent
// of where they happen to be hosted. In practice Tiptap's insert-image
// command only ever produces Blob URLs (see EventContentEditor.tsx), this
// stays a superset check on purpose rather than assuming that's the only
// way a markdown image tag could exist.
export const countMarkdownImages = (markdown: string): number =>
  Array.from(markdown.matchAll(MARKDOWN_IMAGE_PATTERN)).length
