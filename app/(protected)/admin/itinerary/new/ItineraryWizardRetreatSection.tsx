import { Retreat } from '../types'
import { useCreateRetreatForm } from './hooks/useCreateRetreatForm'

type ItineraryWizardRetreatSectionProps = {
  retreats: Retreat[]
  onSelectedRetreat: (retreat: Retreat | null) => void
  onAdvanceToEvent: () => void
}

export const ItineraryWizardRetreatSection = ({
  retreats,
  onSelectedRetreat,
  onAdvanceToEvent
}: ItineraryWizardRetreatSectionProps) => {
  const [retreatFormState, retreatFormAction, isCreatingRetreat] =
    useCreateRetreatForm((retreat) => {
      onSelectedRetreat(retreat)
      onAdvanceToEvent()
    })

  return (
    <section>
      <h2>Choose a retreat</h2>
      {retreats.length > 0 ? (
        <ul>
          {retreats.map((retreat) => (
            <li key={retreat.id}>
              <button
                type="button"
                onClick={() => {
                  onSelectedRetreat(retreat)
                  onAdvanceToEvent()
                }}
              >
                {retreat.name} ({retreat.startDate} to {retreat.endDate})
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p>No retreats yet.</p>
      )}

      <h2>Or create a new retreat</h2>
      <form action={retreatFormAction}>
        <label htmlFor="retreat-name">Name</label>
        <input id="retreat-name" name="name" type="text" required />

        <label htmlFor="retreat-start">Start date</label>
        <input id="retreat-start" name="startDate" type="date" required />

        <label htmlFor="retreat-end">End date</label>
        <input id="retreat-end" name="endDate" type="date" required />

        <button type="submit" disabled={isCreatingRetreat}>
          {isCreatingRetreat ? 'Creating...' : 'Create retreat'}
        </button>
        {retreatFormState?.message && (
          <p role="alert">{retreatFormState.message}</p>
        )}
      </form>
    </section>
  )
}
