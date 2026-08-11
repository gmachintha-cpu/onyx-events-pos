import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifySessionToken } from "@/lib/auth";

export default function RootPage() {
  const session = verifySessionToken(cookies().get("onyx_session")?.value);
  if (!session) redirect("/login");
  if (session.role === "admin") redirect("/admin");
  redirect("/events");
}
