"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { callApi } from "@/lib/api";
import { cacheEvents, cacheProducts, getCachedEvents, cacheAllocations } from "@/lib/db";
import type { EventRecord } from "@/lib/types";
import Footer from "@/components/Footer";

export default function EventsPage() {
  const router = useRouter();
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await callApi("bootstrap");
        await cacheProducts(data.products || []);
        await cacheEvents(data.events || []);
        setEvents((data.events || []).filter((e: EventRecord) => e.status === "active"));
      } catch {
        setOffline(true);
        const cached = await getCachedEvents();
        setEvents(cached.filter((e) => e.status === "active"));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function pickEvent(ev: EventRecord) {
    localStorage.setItem("onyx_current_event", ev.id);
    localStorage.setItem("onyx_current_event_name", ev.name);
    // Warm the allocations cache for offline use on this device
    try {
      const data = await callApi("getEventStock", { eventId: ev.id });
      await cacheAllocations(ev.id, data.allocations || []);
    } catch {
      // fine, will use whatever's cached from before
    }
    router.push("/pos");
  }

  return (
    <div className="min-h-screen flex flex-col px-5 safe-top safe-bottom">
      <div className="flex items-center gap-3 pt-6 pb-4">
        <div className="relative w-10 h-10 rounded-xl overflow-hidden ring-1 ring-onyx-border shrink-0">
          <Image src="/icon-192.png" alt="Onyx" fill sizes="40px" />
        </div>
        <div>
          <h1 className="font-display text-xl uppercase tracking-wide">Select Event</h1>
          {offline && <p className="text-xs text-onyx-amber">Offline &mdash; showing cached events</p>}
        </div>
      </div>

      <div className="flex-1">
        {loading ? (
          <p className="text-onyx-mute text-sm mt-8 text-center">Loading events…</p>
        ) : events.length === 0 ? (
          <div className="mt-16 text-center text-onyx-mute">
            <p className="mb-1">No active events yet.</p>
            <p className="text-sm">Ask your admin to create and open one.</p>
          </div>
        ) : (
          <div className="space-y-3 mt-2">
            {events.map((ev) => (
              <button
                key={ev.id}
                onClick={() => pickEvent(ev)}
                className="w-full text-left bg-onyx-surface hover:bg-onyx-surface2 border border-onyx-border rounded-2xl p-4 flex items-center justify-between active:scale-[0.98] transition"
              >
                <div>
                  <p className="font-display text-lg uppercase tracking-wide">{ev.name}</p>
                  <p className="text-onyx-mute text-sm">{ev.date} &middot; {ev.id}</p>
                  {ev.discount?.type === "overall_percent" && (
                    <span className="inline-block mt-1.5 text-xs bg-onyx-amber/15 text-onyx-amber px-2 py-0.5 rounded-full">
                      {ev.discount.overallPercent}% off everything
                    </span>
                  )}
                </div>
                <span className="text-onyx-red text-2xl">&rarr;</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
