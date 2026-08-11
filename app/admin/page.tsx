"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { callApi } from "@/lib/api";
import { todayISO } from "@/lib/format";
import type { EventRecord } from "@/lib/types";

export default function AdminEventsPage() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [date, setDate] = useState(todayISO());
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const data = await callApi("bootstrap");
      setEvents(data.events || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createEvent() {
    if (!name.trim()) return;
    setCreating(true);
    setError("");
    try {
      await callApi("createEvent", { name: name.trim(), date });
      setShowCreate(false);
      setName("");
      await load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCreating(false);
    }
  }

  const statusOrder = { active: 0, draft: 1, closed: 2 };
  const sorted = [...events].sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="font-display text-2xl uppercase">Events</h1>
        <button
          onClick={() => setShowCreate((s) => !s)}
          className="bg-onyx-red text-white text-sm font-semibold px-4 py-2 rounded-xl"
        >
          {showCreate ? "Cancel" : "+ New Event"}
        </button>
      </div>

      {showCreate && (
        <div className="bg-onyx-surface border border-onyx-border rounded-2xl p-4 mb-5 space-y-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Event name, e.g. Colombo Fitness Expo"
            className="w-full bg-onyx-surface2 border border-onyx-border rounded-xl px-4 py-3 outline-none focus:border-onyx-red"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-onyx-surface2 border border-onyx-border rounded-xl px-4 py-3 outline-none focus:border-onyx-red"
          />
          <button
            onClick={createEvent}
            disabled={creating || !name.trim()}
            className="w-full bg-onyx-red text-white font-semibold rounded-xl py-3 disabled:opacity-40"
          >
            {creating ? "Creating…" : "Create event"}
          </button>
          <p className="text-xs text-onyx-mute">
            Next: allocate stock, set discounts and choose tiles from the event page.
          </p>
        </div>
      )}

      {error && <p className="text-onyx-red text-sm mb-3">{error}</p>}

      {loading ? (
        <p className="text-onyx-mute text-sm">Loading…</p>
      ) : sorted.length === 0 ? (
        <p className="text-onyx-mute text-sm mt-8 text-center">No events yet. Create your first one above.</p>
      ) : (
        <div className="space-y-3">
          {sorted.map((ev) => (
            <Link
              key={ev.id}
              href={`/admin/events/${ev.id}`}
              className="block bg-onyx-surface border border-onyx-border rounded-2xl p-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-display text-lg uppercase">{ev.name}</p>
                  <p className="text-onyx-mute text-sm">{ev.date} &middot; {ev.id}</p>
                </div>
                <StatusPill status={ev.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: EventRecord["status"] }) {
  const styles = {
    active: "bg-onyx-green/15 text-onyx-green",
    draft: "bg-onyx-mute/15 text-onyx-mute",
    closed: "bg-onyx-border text-onyx-mute",
  } as const;
  return (
    <span className={`text-xs px-2.5 py-1 rounded-full capitalize ${styles[status]}`}>{status}</span>
  );
}
