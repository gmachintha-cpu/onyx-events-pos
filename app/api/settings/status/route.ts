import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/auth";
import { isGASConfigured } from "@/lib/gas";

export async function GET(req: NextRequest) {
  const session = verifySessionToken(req.cookies.get("onyx_session")?.value);
  if (!session || session.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Admin access required" }, { status: 403 });
  }

  return NextResponse.json({
    ok: true,
    gasConfigured: isGASConfigured(),
    emailConfigured: Boolean(process.env.RESEND_API_KEY && process.env.INVOICE_FROM_EMAIL),
    emailFrom: process.env.INVOICE_FROM_EMAIL || null,
  });
}
