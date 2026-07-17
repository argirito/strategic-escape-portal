"use client";

import { useActionState } from "react";
import { inviteParticipant } from "./actions";

type FormState = { status: "success" | "error"; message: string } | null;

const submitAction = async (
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> => {
  const email = formData.get("email");
  if (typeof email !== "string" || email.length === 0) {
    return { status: "error", message: "Please enter a valid email address." };
  }
  return inviteParticipant(email);
};

const InviteParticipantPage = () => {
  const [state, formAction, isPending] = useActionState(submitAction, null);

  return (
    <main>
      <h1>Invite a participant</h1>
      <p>Enter the participant&apos;s email to send them a sign-in link.</p>
      <form action={formAction}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
        />
        <button type="submit" disabled={isPending}>
          {isPending ? "Sending..." : "Send invitation"}
        </button>
      </form>
      {state?.message && <p role="status">{state.message}</p>}
    </main>
  );
};

export default InviteParticipantPage;
