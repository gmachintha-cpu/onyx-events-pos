import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = verifySessionToken(req.cookies.get("onyx_session")?.value);
  if (!session) {
    return NextResponse.json({ ok: false, error: "Not signed in" }, { status: 401 });
  }

  const { to, subject, text, pdfBase64, filename } = await req.json();

  if (!to) {
    return NextResponse.json({ ok: false, error: "Recipient email required" }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const fromAddress = process.env.INVOICE_FROM_EMAIL;

  if (!apiKey || !fromAddress) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Email sending isn't configured yet - RESEND_API_KEY and INVOICE_FROM_EMAIL need to be set in Vercel.",
      },
      { status: 503 }
    );
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [to],
        subject: subject || "Your Onyx Nutrition Invoice",
        text: text || "Please find your invoice attached. Thank you for your purchase!",
        attachments: [
          {
            filename: filename || "invoice.pdf",
            content: pdfBase64,
          },
        ],
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: data.message || "Resend rejected the email" },
        { status: 502 }
      );
    }
    return NextResponse.json({ ok: true, id: data.id });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || "Email send failed" }, { status: 500 });
  }
}
