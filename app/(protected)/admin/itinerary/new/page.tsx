import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { participantsEvents, retreats, users } from "@/db/schema";
import ItineraryWizard from "./ItineraryWizard";

const ItineraryNewPage = async () => {
  const [retreatRows, participantRows] = await Promise.all([
    db.select().from(retreats).orderBy(asc(retreats.startDate)),
    db
      .select({ id: users.id, email: users.email, name: users.name })
      .from(users)
      .where(eq(users.role, "participant")),
  ]);

  const participantIds = participantRows.map((participant) => participant.id);

  const bookingRows = participantIds.length
    ? await db
        .select({
          participantId: participantsEvents.participantId,
          start: participantsEvents.startDatetime,
          end: participantsEvents.endDatetime,
        })
        .from(participantsEvents)
        .where(inArray(participantsEvents.participantId, participantIds))
    : [];

  const bookingsByParticipant: Record<string, { start: string; end: string }[]> = {};
  for (const row of bookingRows) {
    const bookings = bookingsByParticipant[row.participantId] ?? [];
    bookings.push({ start: row.start, end: row.end });
    bookingsByParticipant[row.participantId] = bookings;
  }

  return (
    <ItineraryWizard
      retreats={retreatRows}
      participants={participantRows}
      bookingsByParticipant={bookingsByParticipant}
    />
  );
};

export default ItineraryNewPage;
