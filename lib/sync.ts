"use client";

import { getUnsyncedSales, markSaleSynced, bumpSyncAttempt } from "./db";
import { callApi } from "./api";

let syncing = false;
type Listener = (status: { syncing: boolean; pending: number }) => void;
const listeners = new Set<Listener>();

export function onSyncStatus(fn: Listener) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

async function notify() {
  const pending = (await getUnsyncedSales()).length;
  listeners.forEach((fn) => fn({ syncing, pending }));
}

export async function flushQueue() {
  if (syncing) return;
  if (typeof navigator !== "undefined" && !navigator.onLine) return;

  const pending = await getUnsyncedSales();
  if (pending.length === 0) {
    await notify();
    return;
  }

  syncing = true;
  await notify();
  try {
    const data = await callApi("recordSales", { sales: pending });
    const syncedRefs: string[] = data.syncedRefs || pending.map((s) => s.refNo);
    for (const ref of syncedRefs) {
      await markSaleSynced(ref);
    }
  } catch {
    // Stay queued, bump attempt counters, try again later
    for (const s of pending) await bumpSyncAttempt(s.refNo);
  } finally {
    syncing = false;
    await notify();
  }
}

let started = false;
export function startAutoSync() {
  if (started || typeof window === "undefined") return;
  started = true;
  window.addEventListener("online", () => flushQueue());
  // periodic retry in case 'online' event is missed
  setInterval(() => flushQueue(), 20000);
  flushQueue();
}
