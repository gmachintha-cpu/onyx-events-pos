"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { callApi } from "@/lib/api";
import { formatLKR } from "@/lib/format";
import type { EventRecord, Product, StockAllocation, DiscountType, EventProductOverride } from "@/lib/types";

type Tab = "stock" | "tiles" | "discounts";

export default function AdminEventDetail() {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<EventRecord | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [allocations, setAllocations] = useState<StockAllocation[]>([]);
  const [tab, setTab] = useState<Tab>("stock");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    const [boot, stock] = await Promise.all([
      callApi("bootstrap"),
      callApi("getEventStock", { eventId: id }),
    ]);
    setProducts(boot.products || []);
    setEvent((boot.events || []).find((e: EventRecord) => e.id === id) || null);
    setAllocations(stock.allocations || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const allocMap = useMemo(() => {
    const m = new Map<string, StockAllocation>();
    for (const a of allocations) m.set(a.productId, a);
    return m;
  }, [allocations]);

  async function setStatus(status: EventRecord["status"]) {
    setBusy(true);
    try {
      await callApi(status === "closed" ? "closeEvent" : "reopenEvent", { eventId: id, status });
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (loading || !event) return <p className="text-onyx-mute text-sm">Loading…</p>;

  return (
    <div>
      <Link href="/admin" className="text-xs text-onyx-mute underline underline-offset-2">
        &larr; All events
      </Link>
      <div className="flex items-center justify-between mt-2 mb-4">
        <div>
          <h1 className="font-display text-2xl uppercase">{event.name}</h1>
          <p className="text-onyx-mute text-sm">{event.date} &middot; {event.id}</p>
        </div>
        {event.status !== "closed" ? (
          <button
            onClick={() => setStatus("closed")}
            disabled={busy}
            className="text-sm border border-onyx-border rounded-xl px-3 py-2 text-onyx-mute"
          >
            Close event
          </button>
        ) : (
          <button
            onClick={() => setStatus("active")}
            disabled={busy}
            className="text-sm border border-onyx-border rounded-xl px-3 py-2 text-onyx-green"
          >
            Reopen
          </button>
        )}
      </div>

      {event.status !== "active" && event.status !== "closed" && (
        <div className="mb-4 bg-onyx-amber/10 text-onyx-amber text-sm rounded-xl px-4 py-2.5">
          This event is a draft. Allocate stock and pick tiles, then set it active so staff can see it.
        </div>
      )}
      {event.status === "draft" && (
        <button
          onClick={() => setStatus("active")}
          className="w-full mb-4 bg-onyx-red text-white font-semibold rounded-xl py-3"
        >
          Activate event for staff
        </button>
      )}

      <div className="flex gap-1 mb-4 bg-onyx-surface rounded-xl p-1">
        {(["stock", "tiles", "discounts"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold capitalize ${
              tab === t ? "bg-onyx-red text-white" : "text-onyx-mute"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "stock" && (
        <StockTab eventId={id} products={products} allocMap={allocMap} onSaved={load} />
      )}
      {tab === "tiles" && (
        <TilesTab
          eventId={id}
          products={products}
          allocMap={allocMap}
          tileIds={event.tileProductIds}
          onSaved={load}
        />
      )}
      {tab === "discounts" && <DiscountsTab eventId={id} products={products} event={event} onSaved={load} />}

      <div className="mt-6">
        <Link
          href={`/admin/events/${id}/reconciliation`}
          className="block text-center border border-onyx-border rounded-xl py-3 text-sm text-onyx-mute"
        >
          View reconciliation report &rarr;
        </Link>
      </div>
    </div>
  );
}

function StockTab({
  eventId,
  products,
  allocMap,
  onSaved,
}: {
  eventId: string;
  products: Product[];
  allocMap: Map<string, StockAllocation>;
  onSaved: () => void;
}) {
  // Local pending quantities, seeded from the last-saved values. Nothing
  // hits the server until "Save stock allocation" is pressed - one batch
  // write, so rapid edits can't race each other like the old +/- buttons did.
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    products.forEach((p) => {
      init[p.id] = String(allocMap.get(p.id)?.allocated ?? 0);
    });
    return init;
  });
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  function bump(id: string, delta: number) {
    setValues((v) => {
      const current = parseInt(v[id] || "0", 10) || 0;
      return { ...v, [id]: String(Math.max(0, current + delta)) };
    });
  }

  const dirty = products.some(
    (p) => (parseInt(values[p.id] || "0", 10) || 0) !== (allocMap.get(p.id)?.allocated ?? 0)
  );

  async function save() {
    setSaving(true);
    try {
      const allocations = products.map((p) => ({
        productId: p.id,
        allocated: parseInt(values[p.id] || "0", 10) || 0,
      }));
      await callApi("setEventStock", { eventId, allocations });
      onSaved();
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-2 pb-20">
      <p className="text-xs text-onyx-mute mb-1">
        Type how many units of each product you&apos;re bringing to this event, then save. You can
        come back and change these at any time, even mid-event.
      </p>
      {products.map((p) => {
        const a = allocMap.get(p.id);
        const sold = a?.sold ?? 0;
        return (
          <div
            key={p.id}
            className="bg-onyx-surface border border-onyx-border rounded-xl p-3 flex items-center justify-between"
          >
            <div className="min-w-0 pr-2">
              <p className="font-medium truncate">{p.name}</p>
              {sold > 0 && <p className="text-xs text-onyx-mute">{sold} already sold</p>}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => bump(p.id, -1)}
                className="w-8 h-8 rounded-full bg-onyx-surface2"
              >
                &minus;
              </button>
              <input
                value={values[p.id] ?? "0"}
                onChange={(e) => setValues((v) => ({ ...v, [p.id]: e.target.value.replace(/\D/g, "") }))}
                inputMode="numeric"
                className="w-16 text-center bg-onyx-surface2 border border-onyx-border rounded-lg py-1.5 text-sm outline-none focus:border-onyx-red"
              />
              <button
                onClick={() => bump(p.id, 1)}
                className="w-8 h-8 rounded-full bg-onyx-surface2"
              >
                +
              </button>
            </div>
          </div>
        );
      })}

      <div className="fixed bottom-0 left-0 right-0 px-4 py-4 bg-onyx-black border-t border-onyx-border safe-bottom">
        <button
          onClick={save}
          disabled={saving || !dirty}
          className="w-full bg-onyx-red text-white font-semibold rounded-xl py-3.5 disabled:opacity-40"
        >
          {saving ? "Saving…" : justSaved ? "Saved ✓" : dirty ? "Save stock allocation" : "No changes to save"}
        </button>
      </div>
    </div>
  );
}

function TilesTab({
  eventId,
  products,
  allocMap,
  tileIds,
  onSaved,
}: {
  eventId: string;
  products: Product[];
  allocMap: Map<string, StockAllocation>;
  tileIds: string[];
  onSaved: () => void;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set(tileIds));
  const [saving, setSaving] = useState(false);
  const allocated = products.filter((p) => (allocMap.get(p.id)?.allocated ?? 0) > 0);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  async function save() {
    setSaving(true);
    try {
      await callApi("setEventTiles", { eventId, tileProductIds: Array.from(selected) });
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <p className="text-xs text-onyx-mute mb-3">
        Choose which allocated products show as tiles on the staff home screen for this event.
      </p>
      {allocated.length === 0 ? (
        <p className="text-onyx-mute text-sm">Allocate stock first, then choose tiles here.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 mb-4">
          {allocated.map((p) => (
            <button
              key={p.id}
              onClick={() => toggle(p.id)}
              className={`text-left rounded-xl p-3 border ${
                selected.has(p.id) ? "border-onyx-red bg-onyx-red/10" : "border-onyx-border bg-onyx-surface"
              }`}
            >
              <p className="text-sm font-medium truncate">{p.name}</p>
              <p className="text-xs text-onyx-mute">{formatLKR(p.price)}</p>
            </button>
          ))}
        </div>
      )}
      <button
        onClick={save}
        disabled={saving}
        className="w-full bg-onyx-red text-white font-semibold rounded-xl py-3 disabled:opacity-40"
      >
        {saving ? "Saving…" : "Save tiles"}
      </button>
    </div>
  );
}

function DiscountsTab({
  eventId,
  products,
  event,
  onSaved,
}: {
  eventId: string;
  products: Product[];
  event: EventRecord;
  onSaved: () => void;
}) {
  const [type, setType] = useState<DiscountType>(event.discount?.type || "none");
  const [percent, setPercent] = useState(event.discount?.overallPercent ?? 10);
  const [overrides, setOverrides] = useState<EventProductOverride[]>(
    event.discount?.productOverrides || []
  );
  const [saving, setSaving] = useState(false);

  function overridePriceFor(id: string) {
    return overrides.find((o) => o.productId === id)?.overridePrice ?? "";
  }

  function setOverridePrice(id: string, price: string) {
    const n = parseFloat(price);
    setOverrides((prev) => {
      const rest = prev.filter((o) => o.productId !== id);
      if (!price || isNaN(n)) return rest;
      return [...rest, { productId: id, overridePrice: n }];
    });
  }

  async function save() {
    setSaving(true);
    try {
      await callApi("setDiscount", {
        eventId,
        discount: {
          type,
          overallPercent: type === "overall_percent" ? percent : undefined,
          productOverrides: type === "product_override" ? overrides : undefined,
        },
      });
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            ["none", "None"],
            ["overall_percent", "% Off All"],
            ["product_override", "Per Product"],
          ] as [DiscountType, string][]
        ).map(([val, label]) => (
          <button
            key={val}
            onClick={() => setType(val)}
            className={`py-2.5 rounded-xl text-sm font-medium border ${
              type === val ? "bg-onyx-red border-onyx-red text-white" : "border-onyx-border text-onyx-mute"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {type === "overall_percent" && (
        <div>
          <label className="text-xs text-onyx-mute uppercase tracking-wide mb-1.5 block">
            Percent off everything
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={70}
              value={percent}
              onChange={(e) => setPercent(Number(e.target.value))}
              className="flex-1"
            />
            <span className="font-display text-xl w-14 text-right">{percent}%</span>
          </div>
        </div>
      )}

      {type === "product_override" && (
        <div className="space-y-2">
          <p className="text-xs text-onyx-mute">
            Set an event-special price for specific products. Leave blank to keep the normal price.
          </p>
          {products.map((p) => (
            <div key={p.id} className="flex items-center justify-between bg-onyx-surface border border-onyx-border rounded-xl p-3">
              <div className="min-w-0 pr-2">
                <p className="text-sm font-medium truncate">{p.name}</p>
                <p className="text-xs text-onyx-mute">Normal: {formatLKR(p.price)}</p>
              </div>
              <input
                value={overridePriceFor(p.id)}
                onChange={(e) => setOverridePrice(p.id, e.target.value)}
                placeholder="Rs."
                inputMode="numeric"
                className="w-24 text-right bg-onyx-surface2 border border-onyx-border rounded-lg px-2 py-1.5 text-sm outline-none"
              />
            </div>
          ))}
        </div>
      )}

      <button
        onClick={save}
        disabled={saving}
        className="w-full bg-onyx-red text-white font-semibold rounded-xl py-3 disabled:opacity-40"
      >
        {saving ? "Saving…" : "Save discount settings"}
      </button>
    </div>
  );
}
