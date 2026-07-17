import { redirect } from "next/navigation";
import { auth } from "@/auth";

const PostLoginPage = async () => {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  redirect(session.user.role === "admin" ? "/admin" : "/participant");
};

export default PostLoginPage;
