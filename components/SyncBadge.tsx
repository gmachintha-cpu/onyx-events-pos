"use client";

import { useEffect, useState } from "react";
import { onSyncStatus, flushQueue } from "@/lib/sync";

export default function SyncBadge() {
  const [online, setOnline] = useState(true);
  const [status, setStatus] = useState({ syncing: false, pending: 0 });

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    const unsub = onSyncStatus(setStatus);
    flushQueue();
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      unsub();
    };
  }, []);

  if (!online) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-onyx-amber bg-onyx-amber/10 px-2.5 py-1 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-onyx-amber" />
        Offline{status.pending > 0 ? ` · ${status.pending} queued` : ""}
      </span>
    );
  }
  if (status.pending > 0) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-onyx-mute bg-onyx-surface2 px-2.5 py-1 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-onyx-mute animate-pulse" />
        Syncing {status.pending}…
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1.5 text-xs text-onyx-green bg-onyx-green/10 px-2.5 py-1 rounded-full">
      <span className="w-1.5 h-1.5 rounded-full bg-onyx-green" />
      Synced
    </span>
  );
}
