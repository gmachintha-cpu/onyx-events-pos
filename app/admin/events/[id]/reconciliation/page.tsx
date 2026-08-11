"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { callApi } from "@/lib/api";
import { formatLKR } from "@/lib/format";
import type { ReconciliationRow } from "@/lib/types";

export default function ReconciliationPage() {
  const { id } = useParams<{ id: string }>();
  const [rows, setRows] = useState<ReconciliationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalRevenue, setTotalRevenue] = useState(0);

  useEffect(() => {
    (async () => {
      const data = await callApi("getReconciliation", { eventId: id });
      setRows(data.rows || []);
      setTotalRevenue(data.totalRevenue || 0);
      setLoading(false);
    })();
  }, [id]);

  const totals = rows.reduce(
    (acc, r) => ({
      allocated: acc.allocated + r.allocated,
      sold: acc.sold + r.sold,
      remaining: acc.remaining + r.remaining,
    }),
    { allocated: 0, sold: 0, remaining: 0 }
  );

  return (
    <div>
      <Link href={`/admin/events/${id}`} className="text-xs text-onyx-mute underline underline-offset-2">
        &larr; Back to event
      </Link>
      <h1 className="font-display text-2xl uppercase mt-2 mb-1">Reconciliation</h1>
      <p className="text-onyx-mute text-sm mb-4">Allocated vs sold vs remaining stock</p>

      <div className="bg-onyx-surface border border-onyx-border rounded-2xl p-4 mb-4">
        <p className="text-xs text-onyx-mute uppercase tracking-wide">Total revenue</p>
        <p className="font-display text-3xl">{formatLKR(totalRevenue)}</p>
      </div>

      {loading ? (
        <p className="text-onyx-mute text-sm">Loading…</p>
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-4 text-xs text-onyx-mute px-3">
            <span className="col-span-2">Product</span>
            <span className="text-right">Sold</span>
            <span className="text-right">Left</span>
          </div>
          {rows.map((r) => (
            <div
              key={r.productId}
              className="grid grid-cols-4 items-center bg-onyx-surface border border-onyx-border rounded-xl p-3"
            >
              <span className="col-span-2 text-sm truncate pr-2">{r.productName}</span>
              <span className="text-right text-sm">{r.sold}/{r.allocated}</span>
              <span className={`text-right text-sm font-medium ${r.remaining === 0 ? "text-onyx-mute" : "text-onyx-green"}`}>
                {r.remaining}
              </span>
            </div>
          ))}
          <div className="grid grid-cols-4 items-center bg-onyx-surface2 rounded-xl p-3 font-semibold">
            <span className="col-span-2 text-sm">Total</span>
            <span className="text-right text-sm">{totals.sold}/{totals.allocated}</span>
            <span className="text-right text-sm">{totals.remaining}</span>
          </div>
        </div>
      )}
    </div>
  );
}
