"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import { createEvent, createRetreat, saveParticipantAssignments } from "./actions";

type Retreat = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
};

type Participant = {
  id: string;
  email: string;
  name: string | null;
};

type Booking = { start: string; end: string };

type ParticipantRow = {
  participantId: string;
  excluded: boolean;
  startTime: string;
  endTime: string;
};

type Stage = "retreat" | "event" | "participants";

type FormMessage = { message: string } | null;

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const rangesOverlap = (
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
) => aStart < bEnd && aEnd > bStart;

const ItineraryWizard = ({
  retreats,
  participants,
  bookingsByParticipant,
}: {
  retreats: Retreat[];
  participants: Participant[];
  bookingsByParticipant: Record<string, Booking[]>;
}) => {
  const [stage, setStage] = useState<Stage>("retreat");
  const [selectedRetreat, setSelectedRetreat] = useState<Retreat | null>(null);
  const [eventId, setEventId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  const [isGroupEvent, setIsGroupEvent] = useState(false);
  const [date, setDate] = useState("");
  const [groupStart, setGroupStart] = useState("");
  const [groupEnd, setGroupEnd] = useState("");
  const [rows, setRows] = useState<ParticipantRow[]>(() =>
    participants.map((participant) => ({
      participantId: participant.id,
      excluded: false,
      startTime: "",
      endTime: "",
    })),
  );

  const [isSaving, startSaveTransition] = useTransition();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const createRetreatSubmit = async (
    _prevState: FormMessage,
    formData: FormData,
  ): Promise<FormMessage> => {
    const name = formData.get("name");
    const startDate = formData.get("startDate");
    const endDate = formData.get("endDate");

    if (
      typeof name !== "string" ||
      typeof startDate !== "string" ||
      typeof endDate !== "string"
    ) {
      return { message: "Please fill in all fields." };
    }

    const result = await createRetreat({ name, startDate, endDate });
    if (result.status === "error") {
      return { message: result.message };
    }

    setSelectedRetreat(result.retreat);
    setStage("event");
    return null;
  };

  const [retreatFormState, retreatFormAction, isCreatingRetreat] =
    useActionState(createRetreatSubmit, null);

  const createEventSubmit = async (
    _prevState: FormMessage,
    formData: FormData,
  ): Promise<FormMessage> => {
    if (!selectedRetreat) {
      return { message: "No retreat selected." };
    }

    setSuccessMessage(null);

    const titleValue = formData.get("title");
    const descriptionValue = formData.get("description");
    const imageUrlValue = formData.get("imageUrl");

    if (typeof titleValue !== "string" || typeof descriptionValue !== "string") {
      return { message: "Title and description are required." };
    }

    const result = await createEvent({
      retreatId: selectedRetreat.id,
      title: titleValue,
      description: descriptionValue,
      imageUrl: typeof imageUrlValue === "string" ? imageUrlValue : "",
    });

    if (result.status === "error") {
      return { message: result.message };
    }

    setEventId(result.eventId);
    setStage("participants");
    return null;
  };

  const [eventFormState, eventFormAction, isCreatingEvent] = useActionState(
    createEventSubmit,
    null,
  );

  const updateRow = (participantId: string, patch: Partial<ParticipantRow>) => {
    setRows((prev) =>
      prev.map((row) =>
        row.participantId === participantId ? { ...row, ...patch } : row,
      ),
    );
  };

  const includedRows = rows.filter((row) => !row.excluded);

  const conflicts = useMemo(() => {
    if (isGroupEvent || !date) return {};

    const result: Record<string, string> = {};

    for (const row of includedRows) {
      if (!row.startTime || !row.endTime) continue;
      if (row.startTime === row.endTime) {
        result[row.participantId] = "Start and end time can't be the same.";
        continue;
      }

      const start = toMinutes(row.startTime);
      const end = toMinutes(row.endTime);

      const other = includedRows.find((candidate) => {
        if (candidate.participantId === row.participantId) return false;
        if (!candidate.startTime || !candidate.endTime) return false;
        return rangesOverlap(
          start,
          end,
          toMinutes(candidate.startTime),
          toMinutes(candidate.endTime),
        );
      });
      if (other) {
        const otherParticipant = participants.find(
          (participant) => participant.id === other.participantId,
        );
        result[row.participantId] =
          `Overlaps with ${otherParticipant?.name ?? otherParticipant?.email ?? "another participant"} in this event.`;
        continue;
      }

      const existingForDay = (bookingsByParticipant[row.participantId] ?? []).filter(
        (booking) => booking.start.slice(0, 10) === date,
      );
      const clashing = existingForDay.find((booking) =>
        rangesOverlap(
          start,
          end,
          toMinutes(booking.start.slice(11, 16)),
          toMinutes(booking.end.slice(11, 16)),
        ),
      );
      if (clashing) {
        result[row.participantId] =
          `Already booked ${clashing.start.slice(11, 16)}-${clashing.end.slice(11, 16)} that day.`;
      }
    }

    return result;
  }, [includedRows, date, isGroupEvent, bookingsByParticipant, participants]);

  const groupZeroDuration =
    isGroupEvent && groupStart !== "" && groupStart === groupEnd;
  const groupIncomplete = isGroupEvent && (!groupStart || !groupEnd);
  const individualIncomplete =
    !isGroupEvent &&
    (includedRows.length === 0 ||
      includedRows.some((row) => !row.startTime || !row.endTime));
  const hasConflicts = Object.keys(conflicts).length > 0;

  const saveDisabled =
    !date ||
    (isGroupEvent
      ? groupIncomplete || groupZeroDuration
      : individualIncomplete || hasConflicts) ||
    isSaving;

  const resetParticipantRows = () =>
    participants.map((participant) => ({
      participantId: participant.id,
      excluded: false,
      startTime: "",
      endTime: "",
    }));

  const handleSave = () => {
    if (!eventId) return;
    setSaveError(null);
    setSuccessMessage(null);

    const assignments = isGroupEvent
      ? participants.map((participant) => ({
          participantId: participant.id,
          startTime: groupStart,
          endTime: groupEnd,
        }))
      : includedRows.map((row) => ({
          participantId: row.participantId,
          startTime: row.startTime,
          endTime: row.endTime,
        }));

    startSaveTransition(async () => {
      const result = await saveParticipantAssignments({
        eventId,
        date,
        isGroupEvent,
        assignments,
      });

      if (result.status === "error") {
        setSaveError(result.message);
        return;
      }

      setSuccessMessage("Saved successfully.");
      setStage("event");
      setEventId(null);
      setTitle("");
      setDescription("");
      setImageUrl("");
      setIsGroupEvent(false);
      setDate("");
      setGroupStart("");
      setGroupEnd("");
      setRows(resetParticipantRows());
    });
  };

  return (
    <main>
      <h1>Create Itinerary</h1>

      {stage === "retreat" && (
        <section>
          <h2>Choose a retreat</h2>
          {retreats.length > 0 ? (
            <ul>
              {retreats.map((retreat) => (
                <li key={retreat.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRetreat(retreat);
                      setStage("event");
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
              {isCreatingRetreat ? "Creating..." : "Create retreat"}
            </button>
            {retreatFormState?.message && (
              <p role="alert">{retreatFormState.message}</p>
            )}
          </form>
        </section>
      )}

      {stage === "event" && selectedRetreat && (
        <section>
          <p>Retreat: {selectedRetreat.name}</p>
          {successMessage && <p role="status">{successMessage}</p>}
          <form action={eventFormAction}>
            <label htmlFor="title">Title</label>
            <input
              id="title"
              name="title"
              type="text"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />

            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              required
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />

            <label htmlFor="imageUrl">Image URL (optional)</label>
            <input
              id="imageUrl"
              name="imageUrl"
              type="text"
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
            />

            <button
              type="submit"
              disabled={
                !title.trim() || !description.trim() || isCreatingEvent
              }
            >
              {isCreatingEvent ? "Saving..." : "Next"}
            </button>
            {eventFormState?.message && (
              <p role="alert">{eventFormState.message}</p>
            )}
          </form>
        </section>
      )}

      {stage === "participants" && selectedRetreat && (
        <section>
          <label htmlFor="is-group-event">
            <input
              id="is-group-event"
              type="checkbox"
              checked={isGroupEvent}
              onChange={(event) => setIsGroupEvent(event.target.checked)}
            />
            Is a group event
          </label>

          <label htmlFor="date">Date</label>
          <input
            id="date"
            type="date"
            value={date}
            min={selectedRetreat.startDate}
            max={selectedRetreat.endDate}
            onChange={(event) => setDate(event.target.value)}
          />

          {isGroupEvent ? (
            <fieldset>
              <legend>Time for all active participants</legend>
              <label htmlFor="group-start">Start time</label>
              <input
                id="group-start"
                type="time"
                value={groupStart}
                onChange={(event) => setGroupStart(event.target.value)}
              />
              <label htmlFor="group-end">End time</label>
              <input
                id="group-end"
                type="time"
                value={groupEnd}
                onChange={(event) => setGroupEnd(event.target.value)}
              />
              {groupZeroDuration && (
                <p role="alert">Start and end time can&apos;t be the same.</p>
              )}
            </fieldset>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Participant</th>
                  <th>Not for this event</th>
                  <th>Start time</th>
                  <th>End time</th>
                  <th>Conflict</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const participant = participants.find(
                    (candidate) => candidate.id === row.participantId,
                  );
                  return (
                    <tr key={row.participantId}>
                      <td>{participant?.name ?? participant?.email}</td>
                      <td>
                        <input
                          type="checkbox"
                          checked={row.excluded}
                          onChange={(event) =>
                            updateRow(row.participantId, {
                              excluded: event.target.checked,
                            })
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="time"
                          value={row.startTime}
                          disabled={row.excluded}
                          onChange={(event) =>
                            updateRow(row.participantId, {
                              startTime: event.target.value,
                            })
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="time"
                          value={row.endTime}
                          disabled={row.excluded}
                          onChange={(event) =>
                            updateRow(row.participantId, {
                              endTime: event.target.value,
                            })
                          }
                        />
                      </td>
                      <td>
                        {!row.excluded && conflicts[row.participantId] && (
                          <span role="alert">{conflicts[row.participantId]}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          <button type="button" disabled={saveDisabled} onClick={handleSave}>
            {isSaving ? "Saving..." : "Save"}
          </button>
          {saveError && <p role="alert">{saveError}</p>}
        </section>
      )}
    </main>
  );
};

export default ItineraryWizard;
