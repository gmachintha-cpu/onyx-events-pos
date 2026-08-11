"use client";

import { useEffect, useState } from "react";

interface Status {
  gasConfigured: boolean;
  emailConfigured: boolean;
  emailFrom: string | null;
}

export default function SettingsPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/settings/status");
        const data = await res.json();
        if (data.ok) setStatus(data);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="pb-10">
      <h1 className="font-display text-2xl uppercase mb-1">Settings</h1>
      <p className="text-onyx-mute text-sm mb-5">
        Connection status for the sheet backend and invoice sending. The actual credentials live
        in Vercel&apos;s Environment Variables, not here — this just tells you what&apos;s live.
      </p>

      {loading ? (
        <p className="text-onyx-mute text-sm">Checking…</p>
      ) : (
        <div className="space-y-3">
          <StatusCard
            title="Google Sheet backend"
            ok={status?.gasConfigured ?? false}
            okText="Connected"
            missingText="Not connected - GAS_EVENTS_URL isn't set in Vercel"
          >
            Everything (events, stock, sales, catalog) reads and writes through this. If this
            shows not connected, the app is running in demo mode with no real data saved.
          </StatusCard>

          <StatusCard
            title="Email invoices (Resend)"
            ok={status?.emailConfigured ?? false}
            okText={status?.emailFrom ? `Sending as ${status.emailFrom}` : "Connected"}
            missingText="Not configured - RESEND_API_KEY / INVOICE_FROM_EMAIL missing in Vercel"
          >
            When off, tapping Email at checkout falls back to downloading the PDF and opening a
            draft email for staff to send manually.
          </StatusCard>

          <div className="bg-onyx-surface border border-onyx-border rounded-2xl p-4">
            <p className="font-display text-lg uppercase mb-1">WhatsApp invoices</p>
            <p className="text-sm text-onyx-mute mb-2">
              Always available, no setup needed — checkout sends an order summary as a WhatsApp
              message to whatever number staff enter (just the local 07XXXXXXXX format, no +94
              needed). Opens whichever WhatsApp is already installed on the staff phone.
            </p>
            <p className="text-sm text-onyx-mute">
              A fully automated send — from a dedicated business number, no app switch at all —
              needs Meta&apos;s WhatsApp Business Platform: a verified business phone number and an
              approved message template (Meta&apos;s approval, typically 1–3 days, not something
              configurable here). Worth doing once volume justifies it; ask if you want to start
              that process.
            </p>
          </div>

          <div className="bg-onyx-surface border border-onyx-border rounded-2xl p-4">
            <p className="font-display text-lg uppercase mb-1">Where to change these</p>
            <p className="text-sm text-onyx-mute">
              Vercel dashboard → your project → Settings → Environment Variables. After changing
              any value, trigger a new Deployment for it to take effect — saving the variable
              alone doesn&apos;t update a deployment already running.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusCard({
  title,
  ok,
  okText,
  missingText,
  children,
}: {
  title: string;
  ok: boolean;
  okText: string;
  missingText: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-onyx-surface border border-onyx-border rounded-2xl p-4">
      <div className="flex items-center justify-between mb-1">
        <p className="font-display text-lg uppercase">{title}</p>
        <span
          className={`text-xs px-2.5 py-1 rounded-full flex items-center gap-1.5 ${
            ok ? "bg-onyx-green/15 text-onyx-green" : "bg-onyx-amber/15 text-onyx-amber"
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${ok ? "bg-onyx-green" : "bg-onyx-amber"}`} />
          {ok ? okText : "Not configured"}
        </span>
      </div>
      {!ok && <p className="text-xs text-onyx-amber mb-2">{missingText}</p>}
      <p className="text-sm text-onyx-mute">{children}</p>
    </div>
  );
}
