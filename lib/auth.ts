import "server-only";
import crypto from "crypto";

export type Role = "staff" | "admin";

const SECRET = process.env.SESSION_SECRET || "onyx-events-dev-secret-change-me";
const SESSION_DAYS = 14;

function sign(value: string) {
  return crypto.createHmac("sha256", SECRET).update(value).digest("hex").slice(0, 32);
}

export function createSessionToken(role: Role, staffName: string): string {
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = `${role}|${encodeURIComponent(staffName)}|${expires}`;
  const sig = sign(payload);
  return `${payload}|${sig}`;
}

export function verifySessionToken(
  token: string | undefined
): { role: Role; staffName: string } | null {
  if (!token) return null;
  const parts = token.split("|");
  if (parts.length !== 4) return null;
  const [role, staffName, expires, sig] = parts;
  const payload = `${role}|${staffName}|${expires}`;
  if (sign(payload) !== sig) return null;
  if (Date.now() > Number(expires)) return null;
  if (role !== "staff" && role !== "admin") return null;
  return { role, staffName: decodeURIComponent(staffName) };
}

export function checkPassword(role: Role, password: string): boolean {
  const staffPw = process.env.STAFF_PASSWORD || "";
  const adminPw = process.env.ADMIN_PASSWORD || "";
  if (role === "admin") return password === adminPw && adminPw.length > 0;
  // Admin password also grants staff/POS access, since Achintha needs to
  // be able to run the POS himself without a second login.
  return (password === staffPw && staffPw.length > 0) || (password === adminPw && adminPw.length > 0);
}
