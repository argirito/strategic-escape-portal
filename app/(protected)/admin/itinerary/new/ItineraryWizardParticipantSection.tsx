'use client'

import { SetStateAction } from 'react'
import { toast } from 'sonner'
import { Info, Save, TriangleAlert, Users } from 'lucide-react'
import { CardWrapper } from '@/components/card-wrapper/CardWrapper'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { useSaveParticipantAssignments } from './hooks/useSaveParticipantAssignments'
import { Booking, Participant, ParticipantRow, Retreat } from '../types'
import { useCheckConflicts } from './hooks/useCheckConflicts'
import { cn } from '@/lib/utils'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip'
import { ParticipantReusePicker } from './ParticipantReusePicker'

type ItineraryWizardParticipantSectionProps = {
  isGroupEvent: boolean
  setIsGroupEvent: (isGroupEvent: boolean) => void
  selectedRetreat: Retreat
  eventTitle: string
  date: string
  setDate: (g: string) => void
  groupStart: string
  setGroupStart: (g: string) => void
  setGroupEnd: (g: string) => void
  groupEnd: string
  rows: ParticipantRow[]
  setRows: (value: SetStateAction<ParticipantRow[]>) => void
  participants: Participant[]
  onSuccess: () => void
  includedRows: ParticipantRow[]
  eventId: string | null
  bookingsByParticipant: Record<string, Booking[]>
  availableParticipants: Participant[]
  onParticipantReassigned: (participant: Participant) => void
  isGroupEventLocked: boolean
}

export const ItineraryWizardParticipantSection = ({
  isGroupEvent,
  setIsGroupEvent,
  selectedRetreat,
  date,
  setDate,
  groupStart,
  setGroupStart,
  groupEnd,
  setGroupEnd,
  rows,
  setRows,
  participants,
  onSuccess,
  includedRows,
  eventTitle,
  eventId,
  bookingsByParticipant,
  availableParticipants,
  onParticipantReassigned,
  isGroupEventLocked
}: ItineraryWizardParticipantSectionProps) => {
  const { handleSave, isSaving, saveError } = useSaveParticipantAssignments({
    eventId,
    retreatId: selectedRetreat.id,
    date,
    isGroupEvent,
    groupStart,
    groupEnd,
    includedRows,
    onSuccess: () => {
      toast.success('Saved successfully.')
      onSuccess()
    }
  })

  const { conflicts } = useCheckConflicts({
    isGroupEvent,
    date,
    includedRows,
    participants,
    bookingsByParticipant,
    groupStart,
    groupEnd,
    currentEventId: eventId
  })

  const groupInvalidDuration =
    isGroupEvent &&
    groupStart !== '' &&
    groupEnd !== '' &&
    groupStart >= groupEnd

  const groupIncomplete =
    isGroupEvent && (!groupStart || !groupEnd || includedRows.length === 0)

  const hasConflicts = Object.keys(conflicts).length > 0

  const individualIncomplete =
    !isGroupEvent &&
    (includedRows.length === 0 ||
      includedRows.some((row) => !row.startTime || !row.endTime))

  const saveDisabled =
    !date ||
    (isGroupEvent
      ? groupIncomplete || groupInvalidDuration
      : individualIncomplete) ||
    hasConflicts ||
    isSaving

  const updateRow = (participantId: string, patch: Partial<ParticipantRow>) => {
    setRows((prev: ParticipantRow[]) =>
      prev.map((row) =>
        row.participantId === participantId ? { ...row, ...patch } : row
      )
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <ParticipantReusePicker
        retreat={selectedRetreat}
        availableParticipants={availableParticipants}
        onReassigned={onParticipantReassigned}
      />

      <CardWrapper
        title="Assign participants"
        description={`Event: ${eventTitle}`}
        footer={
          <div className="flex flex-col gap-2 w-full">
            <Button
              type="button"
              disabled={saveDisabled}
              onClick={handleSave}
              className="self-start"
            >
              <Save className="size-4" />
              {isSaving ? 'Saving...' : 'Save'}
            </Button>
            {saveError && (
              <p
                role="alert"
                className="flex items-center gap-2 text-sm text-destructive"
              >
                <TriangleAlert className="size-4" />
                {saveError}
              </p>
            )}
          </div>
        }
      >
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Switch
                id="is-group-event"
                checked={isGroupEvent}
                disabled={isGroupEventLocked}
                onCheckedChange={setIsGroupEvent}
              />
              <Label
                htmlFor="is-group-event"
                className="flex items-center gap-2"
              >
                <Users className="size-4" />
                Is a group event
              </Label>
            </div>
            {isGroupEventLocked && (
              <p className="text-sm text-muted-foreground">
                Inherited from the linked event, cannot be changed here.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              value={date}
              min={selectedRetreat.startDate}
              max={selectedRetreat.endDate}
              onChange={(event) => setDate(event.target.value)}
              className="max-w-xs"
            />
          </div>
          <div
            className={cn(
              'flex gap-6',
              isGroupEvent ? 'flex-row items-start' : 'flex-col'
            )}
          >
            {isGroupEvent && (
              <fieldset className="flex w-64 shrink-0 flex-col gap-4">
                <legend className="mb-2 text-sm font-medium">
                  Time for included participants
                </legend>
                <div className="flex gap-4">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="group-start">Start time</Label>
                    <Input
                      id="group-start"
                      type="time"
                      value={groupStart}
                      onChange={(event) => setGroupStart(event.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="group-end">End time</Label>
                    <Input
                      id="group-end"
                      type="time"
                      value={groupEnd}
                      onChange={(event) => setGroupEnd(event.target.value)}
                    />
                  </div>
                </div>
                {groupInvalidDuration && (
                  <p
                    role="alert"
                    className="flex items-center gap-2 text-sm text-destructive"
                  >
                    <TriangleAlert className="size-4" />
                    Start time must be before end time.
                  </p>
                )}
              </fieldset>
            )}

            <div className="flex-1">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Participant</TableHead>
                    <TableHead className="text-center">
                      Not for this event
                    </TableHead>
                    {!isGroupEvent && (
                      <>
                        <TableHead>Start time</TableHead>
                        <TableHead>End time</TableHead>
                      </>
                    )}
                    {hasConflicts && (
                      <TableHead className="text-center">Conflict</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => {
                    const participant = participants.find(
                      (candidate) => candidate.id === row.participantId
                    )
                    return (
                      <TableRow key={row.participantId}>
                        <TableCell>
                          {participant?.name ?? participant?.email}
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-center">
                            <Checkbox
                              checked={row.excluded}
                              onCheckedChange={(checked) =>
                                updateRow(row.participantId, {
                                  excluded: checked === true
                                })
                              }
                            />
                          </div>
                        </TableCell>
                        {!isGroupEvent && (
                          <>
                            <TableCell>
                              <Input
                                type="time"
                                value={row.startTime}
                                disabled={row.excluded}
                                onChange={(event) =>
                                  updateRow(row.participantId, {
                                    startTime: event.target.value
                                  })
                                }
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="time"
                                value={row.endTime}
                                disabled={row.excluded}
                                onChange={(event) =>
                                  updateRow(row.participantId, {
                                    endTime: event.target.value
                                  })
                                }
                              />
                            </TableCell>
                          </>
                        )}
                        {hasConflicts && (
                          <TableCell className="text-center">
                            {!row.excluded && conflicts[row.participantId] && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span
                                    role="alert"
                                    tabIndex={0}
                                    className="inline-flex cursor-help text-destructive"
                                  >
                                    <Info className="size-4" />
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent>
                                  {conflicts[row.participantId]}
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </TableCell>
                        )}
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      </CardWrapper>
    </div>
  )
}
