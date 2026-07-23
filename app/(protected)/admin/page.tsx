import { auth, signOut } from "@/auth";

const AdminPage = async () => {
  const session = await auth();

  return (
    <main>
      <h1>Admin dashboard</h1>
      <p>Signed in as {session?.user?.email} (admin).</p>
      <p>
        <a href="/admin/invite">Invite a participant</a>
      </p>
      <p>
        <a href="/admin/itinerary/new">Create Itinerary</a>
      </p>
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

export default AdminPage;
