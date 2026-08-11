"use client";

import { useEffect, useState } from "react";
import { callApi } from "@/lib/api";
import { formatLKR } from "@/lib/format";
import type { Product } from "@/lib/types";

export default function CatalogPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const data = await callApi("bootstrap");
      setProducts(data.products || []);
      setLoading(false);
    })();
  }, []);

  const byCategory = products.reduce<Record<string, Product[]>>((acc, p) => {
    (acc[p.category] ||= []).push(p);
    return acc;
  }, {});

  return (
    <div>
      <h1 className="font-display text-2xl uppercase mb-1">Catalog</h1>
      <p className="text-onyx-mute text-sm mb-4">
        Pulled from your Products sheet. To add or rename products, edit the sheet - it syncs here automatically.
      </p>
      {loading ? (
        <p className="text-onyx-mute text-sm">Loading…</p>
      ) : (
        Object.entries(byCategory).map(([cat, items]) => (
          <div key={cat} className="mb-5">
            <h2 className="text-xs text-onyx-mute uppercase tracking-wide mb-2">{cat}</h2>
            <div className="space-y-1.5">
              {items.map((p) => (
                <div
                  key={p.id}
                  className="flex justify-between bg-onyx-surface border border-onyx-border rounded-xl px-3.5 py-2.5"
                >
                  <span className="text-sm">{p.name}</span>
                  <span className="text-sm text-onyx-mute">{formatLKR(p.price)}</span>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
