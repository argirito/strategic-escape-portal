import { auth, signOut } from "@/auth";

const ParticipantPage = async () => {
  const session = await auth();

  return (
    <main>
      <h1>Your itinerary</h1>
      <p>Signed in as {session?.user?.email} (participant).</p>
      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/login" });
        }}
      >
        <button type="submit">Sign out</button>
      </form>
    </main>
  );
};

export default ParticipantPage;
