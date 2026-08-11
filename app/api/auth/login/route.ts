import { NextRequest, NextResponse } from "next/server";
import { checkPassword, createSessionToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { password, staffName, role } = await req.json();

  const wantsRole: "staff" | "admin" = role === "admin" ? "admin" : "staff";

  if (!password || typeof password !== "string") {
    return NextResponse.json({ ok: false, error: "Password required" }, { status: 400 });
  }
  if (wantsRole === "staff" && (!staffName || !staffName.trim())) {
    return NextResponse.json({ ok: false, error: "Enter your name" }, { status: 400 });
  }
  if (!checkPassword(wantsRole, password)) {
    return NextResponse.json({ ok: false, error: "Incorrect password" }, { status: 401 });
  }

  // If they entered the admin password on the staff form, upgrade them to admin.
  const actualRole =
    wantsRole === "staff" && checkPassword("admin", password) ? "admin" : wantsRole;

  const token = createSessionToken(actualRole, staffName || "Admin");
  const res = NextResponse.json({ ok: true, role: actualRole });
  res.cookies.set("onyx_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 14,
    path: "/",
  });
  return res;
}
