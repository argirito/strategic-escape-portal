import { useActionState } from 'react'
import { createEvent } from '../actions'
import { Retreat } from '../../types'

type FormMessage = { message: string } | null

type UseCreateEventParam = {
  selectedRetreat: Retreat | null
  eventId: string | null
  onMessage: (value: string | null) => void
  onSuccess: (eventId: string) => void
}

export const useCreateEvent = ({
  selectedRetreat,
  eventId,
  onMessage,
  onSuccess
}: UseCreateEventParam) => {
  const submit = async (
    _prevState: FormMessage,
    formData: FormData
  ): Promise<FormMessage> => {
    if (!selectedRetreat) {
      return { message: 'No retreat selected.' }
    }

    onMessage(null)

    const titleValue = formData.get('title')
    const descriptionValue = formData.get('description')
    const imageUrlValue = formData.get('imageUrl')

    if (
      typeof titleValue !== 'string' ||
      typeof descriptionValue !== 'string'
    ) {
      return { message: 'Title and description are required.' }
    }

    const result = await createEvent({
      eventId: eventId ?? undefined,
      retreatId: selectedRetreat.id,
      title: titleValue,
      description: descriptionValue,
      imageUrl: typeof imageUrlValue === 'string' ? imageUrlValue : ''
    })

    if (result.status === 'error') {
      return { message: result.message }
    }

    onSuccess(result.eventId)

    return null
  }

  return useActionState(submit, null)
}
