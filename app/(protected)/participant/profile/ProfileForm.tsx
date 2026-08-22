'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { saveProfileFields } from './actions'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const MAX_PREFERRED_NAME_LENGTH = 100
const MAX_FLIGHT_INFO_LENGTH = 500

type ProfileFormProps = {
  initialPreferredName: string
  initialFlightInfo: string
}

// Deliberately only these two fields, same pattern as IntakeAccordion.tsx
// (useTransition, plain useState, no react-hook-form) but scoped: this page
// never touches emergencyContact/medicalConditions/specialNeeds/allergies,
// those stay editable only from the full intake accordion on the dashboard.
export const ProfileForm = ({
  initialPreferredName,
  initialFlightInfo
}: ProfileFormProps) => {
  const [preferredName, setPreferredName] = useState(initialPreferredName)
  const [flightInfo, setFlightInfo] = useState(initialFlightInfo)
  const [isPending, startTransition] = useTransition()

  const handleSave = () => {
    startTransition(async () => {
      const result = await saveProfileFields({ preferredName, flightInfo })
      if (result.status === 'error') {
        toast.error(result.message)
        return
      }
      toast.success('Saved.')
    })
  }

  return (
    <Card>
      <CardContent>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="profile-preferred-name">
              Preferred name / nickname
            </Label>
            <Input
              id="profile-preferred-name"
              value={preferredName}
              maxLength={MAX_PREFERRED_NAME_LENGTH}
              onChange={(event) => setPreferredName(event.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="profile-flight-info">
              Arrival / departure flight info
            </Label>
            <Textarea
              id="profile-flight-info"
              value={flightInfo}
              maxLength={MAX_FLIGHT_INFO_LENGTH}
              onChange={(event) => setFlightInfo(event.target.value)}
            />
          </div>

          <Button
            type="button"
            className="self-start"
            disabled={isPending}
            onClick={handleSave}
          >
            {isPending ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
