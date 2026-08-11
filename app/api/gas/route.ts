import { NextRequest, NextResponse } from "next/server";
import { callGAS, isGASConfigured } from "@/lib/gas";
import { verifySessionToken } from "@/lib/auth";
import { SEED_PRODUCTS } from "@/lib/seed";

const ADMIN_ONLY_ACTIONS = new Set([
  "createEvent",
  "allocateStock",
  "setEventStock",
  "updateProducts",
  "setEventTiles",
  "setDiscount",
  "closeEvent",
  "reopenEvent",
]);

export async function POST(req: NextRequest) {
  const session = verifySessionToken(req.cookies.get("onyx_session")?.value);
  if (!session) {
    return NextResponse.json({ ok: false, error: "Not signed in" }, { status: 401 });
  }

  const body = await req.json();
  const { action, ...payload } = body;

  if (ADMIN_ONLY_ACTIONS.has(action) && session.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Admin access required" }, { status: 403 });
  }

  if (!isGASConfigured()) {
    return demoFallback(action, payload);
  }

  try {
    const data = await callGAS(action, payload);
    return NextResponse.json({ ok: true, ...data });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || "GAS error" }, { status: 502 });
  }
}

// Lets the app run end-to-end (with in-memory/demo data) before the real
// Google Sheet + Apps Script backend (gas/EventsBackend.gs) is deployed.
// Nothing here persists across server restarts - it's for trying the UI.
function demoFallback(action: string, payload: any) {
  switch (action) {
    case "bootstrap":
      return NextResponse.json({
        ok: true,
        demo: true,
        products: SEED_PRODUCTS,
        events: [],
      });
    case "createEvent":
    case "allocateStock":
    case "setEventStock":
    case "updateProducts":
    case "setEventTiles":
    case "setDiscount":
    case "closeEvent":
    case "reopenEvent":
      return NextResponse.json({ ok: true, demo: true });
    case "recordSales":
      return NextResponse.json({
        ok: true,
        demo: true,
        syncedRefs: (payload.sales || []).map((s: any) => s.refNo),
        note: "GAS_EVENTS_URL not configured - not persisted to Google Sheets.",
      });
    case "getEventStock":
      return NextResponse.json({ ok: true, demo: true, allocations: [] });
    case "getReconciliation":
      return NextResponse.json({ ok: true, demo: true, rows: [], totalRevenue: 0 });
    case "uploadInvoicePDF":
      return NextResponse.json({ ok: true, demo: true, url: null });
    default:
      return NextResponse.json({ ok: true, demo: true });
  }
}
