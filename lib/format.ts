export function formatLKR(n: number): string {
  return "Rs. " + Math.round(n).toLocaleString("en-LK");
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ddmmyy(d = new Date()): string {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}${mm}${yy}`;
}

/** Stable per-device id, persisted in localStorage. Used to keep offline
 * reference numbers unique across multiple phones selling at once. */
export function getDeviceId(): string {
  if (typeof window === "undefined") return "SRV";
  const KEY = "onyx_device_id";
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = Math.random().toString(36).slice(2, 6).toUpperCase();
    localStorage.setItem(KEY, id);
  }
  return id;
}

export function makeEventId(existingCount: number): string {
  return `EVT-${ddmmyy()}-${String(existingCount + 1).padStart(2, "0")}`;
}

export function makeSaleRef(eventId: string, deviceId: string): string {
  const t = Date.now().toString(36).toUpperCase();
  return `${eventId}-${deviceId}-${t}`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-LK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Accepts common Sri Lankan phone entry formats (07XXXXXXXX, 7XXXXXXXX,
 * 947XXXXXXXX, +947XXXXXXXX, with spaces/dashes) and normalizes to the
 * bare international digits wa.me expects (94XXXXXXXXX), so staff never
 * have to type the +94 prefix themselves. */
export function toWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("94") && digits.length === 11) return digits;
  if (digits.startsWith("0") && digits.length === 10) return "94" + digits.slice(1);
  if (digits.length === 9) return "94" + digits;
  return digits; // best effort - let WhatsApp itself reject if still malformed
}
