import { useActionState } from 'react'
import { createRetreat } from '../actions'

type Retreat = {
  id: string
  name: string
  startDate: string
  endDate: string
}

type FormMessage = { message: string } | null

export const useCreateRetreatForm = (
  onSuccess: (retreat: Retreat, hasAvailableParticipant: boolean) => void
) => {
  const submit = async (
    _prevState: FormMessage,
    formData: FormData
  ): Promise<FormMessage> => {
    const name = formData.get('name')
    const startDate = formData.get('startDate')
    const endDate = formData.get('endDate')

    if (
      typeof name !== 'string' ||
      typeof startDate !== 'string' ||
      typeof endDate !== 'string'
    ) {
      return { message: 'Please fill in all fields.' }
    }

    const result = await createRetreat({ name, startDate, endDate })
    if (result.status === 'error') {
      return { message: result.message }
    }

    onSuccess(result.retreat, result.hasAvailableParticipant)
    return null
  }

  return useActionState(submit, null)
}
