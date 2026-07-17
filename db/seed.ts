import { db } from "./index";
import { users } from "./schema";

// One-off script to provision the two co-founder admin accounts, since v1
// has no self-service signup or invite flow (that's a separate future spec).
// Run with: npm run db:seed
const run = async () => {
  const raw = process.env.SEED_ADMIN_EMAILS;
  if (!raw) {
    throw new Error(
      "Missing SEED_ADMIN_EMAILS environment variable (comma-separated admin emails).",
    );
  }

  const emails = raw
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter((email) => email.length > 0);

  if (emails.length === 0) {
    throw new Error("SEED_ADMIN_EMAILS did not contain any valid emails.");
  }

  const inserted = await db
    .insert(users)
    .values(emails.map((email) => ({ email, role: "admin" as const })))
    .onConflictDoNothing({ target: users.email })
    .returning({ email: users.email });

  console.log(
    `Seeded ${inserted.length} admin user(s):`,
    inserted.map((user) => user.email),
  );
};

run()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
