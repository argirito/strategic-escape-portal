"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { auth, signIn } from "@/auth";
import { EMAIL_REGEX } from "@/lib/email";

type InviteState = {
  status: "success" | "error";
  message: string;
};

export const inviteParticipant = async (
  email: string,
): Promise<InviteState> => {
  const session = await auth();

  // Defense in depth: this page already sits under AdminLayout, but the
  // action itself must not trust the page alone (same reasoning as
  // proxy.ts + AdminLayout in Feature 2).
  if (!session?.user || session.user.role !== "admin") {
    return { status: "error", message: "Not authorized." };
  }

  const trimmedEmail = email.trim().toLowerCase();

  if (!EMAIL_REGEX.test(trimmedEmail)) {
    return { status: "error", message: "Please enter a valid email address." };
  }

  const [existing] = await db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.email, trimmedEmail))
    .limit(1);

  if (existing?.role === "admin") {
    return {
      status: "error",
      message:
        "This email belongs to an admin account and can't be invited as a participant.",
    };
  }

  if (!existing) {
    await db.insert(users).values({ email: trimmedEmail, role: "participant" });
  }

  // Same mechanism as app/login/actions.ts. On an unknown email this would
  // be a no-op via the signIn callback in auth.ts, but that can't happen
  // here: the row above is inserted (or already existed as a participant)
  // before this call.
  const result = await signIn("resend", {
    email: trimmedEmail,
    redirect: false,
    redirectTo: "/post-login",
  });

  if (typeof result === "string" && result.includes("/auth/error")) {
    return {
      status: "error",
      message: "Could not send the invitation email. Please try again.",
    };
  }

  return { status: "success", message: "Invitation sent." };
};
