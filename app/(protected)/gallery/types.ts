export type RetreatPhoto = {
  id: string
  blobUrl: string
  uploadedByUserId: string
  uploadedByName: string
  createdAt: string
}

// A photo's day is never stored (see db/schema.ts's comment on
// retreat_photos), always derived from createdAt at read time, this is
// that derivation's output shape: one bucket per day, oldest first,
// matching the itinerary's own day-tab ordering rather than a feed's
// newest-first.
export type PhotoDayGroup = {
  day: string
  photos: RetreatPhoto[]
}
