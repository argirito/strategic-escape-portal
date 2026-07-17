"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { signIn } from "@/auth";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GENERIC_MESSAGE =
  "If that email is registered, a sign-in link is on its way.";

export const requestMagicLink = async (email: string) => {
  const trimmedEmail = email.trim().toLowerCase();

  if (!EMAIL_REGEX.test(trimmedEmail)) {
    return { message: "Please enter a valid email address." };
  }

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, trimmedEmail))
    .limit(1);

  // Only known emails ever trigger a sign-in attempt. The message below is
  // returned either way, so a caller can't tell which branch ran
  // (requirement 1, no account enumeration).
  if (existing) {
    await signIn("resend", {
      email: trimmedEmail,
      redirect: false,
      redirectTo: "/post-login",
    });
  }

  return { message: GENERIC_MESSAGE };
};
