export type Retreat = {
  id: string
  name: string
  startDate: string
  endDate: string
}

export type Participant = {
  id: string
  email: string
  name: string | null
}

export type Booking = { eventId: string; start: string; end: string }

export type ParticipantRow = {
  participantId: string
  excluded: boolean
  startTime: string
  endTime: string
}

export type Stage = 'retreat' | 'event' | 'participants'

export type FormMessage = { message: string } | null

// day/startTime/endTime are null when the event has no participants_events
// rows yet (title-only, never reached a successful participants-step save),
// since an event's date only exists as a derived value from those rows.
export type ItineraryEvent = {
  id: string
  title: string
  description: string
  imageUrl: string | null
  isGroupEvent: boolean
  assignmentCount: number
  day: string | null
  startTime: string | null
  endTime: string | null
}

export type EventAssignment = {
  participantId: string
  startTime: string
  endTime: string
}

export type EventReuseFilter = 'this-retreat' | 'all-retreats'

// The retreat here is the one that originally created the event (its
// events.retreatId), for display in the reuse panel ("comes from Retreat X,
// dates Y-Z"), not the retreat currently being worked on in the wizard.
export type ReusableEvent = {
  id: string
  title: string
  description: string
  imageUrl: string | null
  isGroupEvent: boolean
  retreat: Retreat
}
