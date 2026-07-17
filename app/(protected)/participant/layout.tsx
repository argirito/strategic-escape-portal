import { redirect } from "next/navigation";
import { auth } from "@/auth";

// Independent of proxy.ts: re-checks the session on every request to this
// subtree so a bypassed proxy (see proxy.ts comment) still can't grant access.
const ParticipantLayout = async ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role !== "participant") {
    redirect("/admin");
  }

  return <>{children}</>;
};

export default ParticipantLayout;
