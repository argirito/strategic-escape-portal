'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { reassignParticipant } from '../../invite/actions'
import { Participant, Retreat } from '../types'
import { InviteParticipantModal } from './InviteParticipantModal'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'

type ParticipantReusePickerProps = {
  retreat: Retreat
  availableParticipants: Participant[]
  onReassigned: (participant: Participant) => void
}

export const ParticipantReusePicker = ({
  retreat,
  availableParticipants,
  onReassigned
}: ParticipantReusePickerProps) => {
  const router = useRouter()
  const [participantId, setParticipantId] = useState('')
  const [isPending, startTransition] = useTransition()
  const [inviteModalOpen, setInviteModalOpen] = useState(false)

  const handleAdd = () => {
    const participant = availableParticipants.find(
      (candidate) => candidate.id === participantId
    )
    if (!participant) return

    startTransition(async () => {
      const result = await reassignParticipant(participant.id, retreat.id)

      if (result.status === 'error') {
        toast.error(result.message)
        return
      }

      toast.success(result.message)
      setParticipantId('')
      onReassigned(participant)
      // Same reasoning as InviteParticipantModal: participants is a plain
      // prop in ItineraryWizard.tsx, not useState, so this delivers the
      // just-reassigned participant into the assignment table below without
      // a manual reload (picked up by the existing rows-sync effect there).
      router.refresh()
    })
  }

  return (
    <CardWrapper
      title={
        <span className="flex items-center gap-2">
          <UserPlus className="size-4" />
          Add a participant to this retreat
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={() => setInviteModalOpen(true)}
        >
          Invite a new participant
        </Button>
        <InviteParticipantModal
          retreat={retreat}
          open={inviteModalOpen}
          onOpenChange={setInviteModalOpen}
        />

        {availableParticipants.length > 0 && (
          <div className="flex items-end gap-2">
            <div className="flex flex-1 flex-col gap-2">
              <Label htmlFor="reuse-participant">
                Or reuse an existing participant
              </Label>
              <Select value={participantId} onValueChange={setParticipantId}>
                <SelectTrigger id="reuse-participant" className="w-full">
                  <SelectValue placeholder="Select a participant" />
                </SelectTrigger>
                <SelectContent>
                  {availableParticipants.map((participant) => (
                    <SelectItem key={participant.id} value={participant.id}>
                      {participant.name ?? participant.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              type="button"
              disabled={!participantId || isPending}
              onClick={handleAdd}
            >
              {isPending ? 'Adding...' : 'Add to this retreat'}
            </Button>
          </div>
        )}
      </div>
    </CardWrapper>
  )
}
