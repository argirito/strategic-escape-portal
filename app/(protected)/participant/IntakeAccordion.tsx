'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { IntakeAnswers } from '@/db/schema'
import { saveIntakeAnswers } from './actions'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

type IntakeAccordionProps = {
  initialAnswers: IntakeAnswers
  // false (default, /participant's own usage): collapsed, a secondary
  // section under the itinerary. true (the profile page's usage): this is
  // the main content of that page, starting collapsed left it looking
  // empty ("se queda muy pobre"), reported live.
  defaultOpen?: boolean
}

const FIELDS: {
  key: keyof IntakeAnswers
  label: string
  multiline: boolean
}[] = [
  { key: 'preferredName', label: 'Preferred name / nickname', multiline: false },
  {
    key: 'emergencyContact',
    label: 'Emergency contact (name, relationship, phone)',
    multiline: true
  },
  { key: 'flightInfo', label: 'Arrival / departure flight info', multiline: true },
  {
    key: 'specialNeeds',
    label: 'Special needs / mobility considerations',
    multiline: true
  },
  {
    key: 'medicalConditions',
    label: 'Medical conditions or medications',
    multiline: true
  },
  { key: 'allergies', label: 'Allergies', multiline: true }
]

export const IntakeAccordion = ({
  initialAnswers,
  defaultOpen = false
}: IntakeAccordionProps) => {
  const [answers, setAnswers] = useState<IntakeAnswers>(initialAnswers)
  const [isPending, startTransition] = useTransition()

  const handleChange = (key: keyof IntakeAnswers, value: string) => {
    setAnswers((prev) => ({ ...prev, [key]: value }))
  }

  const handleSave = () => {
    startTransition(async () => {
      const result = await saveIntakeAnswers(answers)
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
        <Accordion
          type="single"
          collapsible
          defaultValue={defaultOpen ? 'additional-info' : undefined}
        >
          <AccordionItem value="additional-info">
            <AccordionTrigger>Additional info</AccordionTrigger>
            <AccordionContent>
              <div className="flex flex-col gap-4">
                {FIELDS.map(({ key, label, multiline }) => (
                  <div key={key} className="flex flex-col gap-2">
                    <Label htmlFor={`intake-${key}`}>{label}</Label>
                    {multiline ? (
                      <Textarea
                        id={`intake-${key}`}
                        value={answers[key]}
                        onChange={(event) =>
                          handleChange(key, event.target.value)
                        }
                      />
                    ) : (
                      <Input
                        id={`intake-${key}`}
                        value={answers[key]}
                        onChange={(event) =>
                          handleChange(key, event.target.value)
                        }
                      />
                    )}
                  </div>
                ))}

                <Button
                  type="button"
                  className="self-start"
                  disabled={isPending}
                  onClick={handleSave}
                >
                  {isPending ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  )
}
