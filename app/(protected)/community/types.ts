export type CommunityMessagePhoto = {
  id: string
  blobUrl: string
}

export type CommunityMessage = {
  id: string
  authorUserId: string
  authorName: string
  authorRole: 'admin' | 'participant'
  content: string | null
  // null both when the message never had one, and when it did but the
  // photo was since deleted from the Gallery (photoId went to null via the
  // FK's ON DELETE SET NULL), the UI can't tell those apart from this
  // shape alone and doesn't need to, both render as "no photo".
  photo: CommunityMessagePhoto | null
  createdAt: string
}

// Pairs createdAt with id, not createdAt alone: two messages can share the
// same timestamp (concurrent sends), id is the tiebreaker that keeps
// cursor-based pagination stable instead of risking a skipped or repeated
// row at the boundary.
export type MessageCursor = {
  createdAt: string
  id: string
}
