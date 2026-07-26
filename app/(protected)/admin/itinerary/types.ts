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

export type Booking = { start: string; end: string }

export type ParticipantRow = {
  participantId: string
  excluded: boolean
  startTime: string
  endTime: string
}

export type Stage = 'retreat' | 'event' | 'participants'

export type FormMessage = { message: string } | null
