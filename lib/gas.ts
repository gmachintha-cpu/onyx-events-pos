import "server-only";

/**
 * Server-side only. Calls the Apps Script Web App deployment that's bound to
 * the Onyx Events Google Sheet (see gas/EventsBackend.gs). The URL and shared
 * secret live in env vars and are never sent to the browser - all client
 * requests go through /api/gas which calls this.
 */
const GAS_URL = process.env.GAS_EVENTS_URL || "";
const GAS_SECRET = process.env.GAS_EVENTS_SECRET || "";

export async function callGAS(action: string, payload: Record<string, any> = {}) {
  if (!GAS_URL) {
    throw new Error(
      "GAS_EVENTS_URL is not configured. Deploy gas/EventsBackend.gs and set the env var."
    );
  }
  const res = await fetch(GAS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, secret: GAS_SECRET, ...payload }),
    // Apps Script web apps can be slow to cold start
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`GAS call failed (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  if (data && data.ok === false) {
    throw new Error(data.error || "GAS returned an error");
  }
  return data;
}

export function isGASConfigured() {
  return Boolean(GAS_URL);
}
