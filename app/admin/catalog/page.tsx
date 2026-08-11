"use client";

import { useEffect, useMemo, useState } from "react";
import { callApi } from "@/lib/api";
import type { Product } from "@/lib/types";export default function CatalogPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [categoryInput, setCategoryInput] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  async function load() {
    setLoading(true);
    const data = await callApi("bootstrap");
    const prods: Product[] = data.products || [];
    setProducts(prods);
    const init: Record<string, string> = {};
    prods.forEach((p) => (init[p.id] = String(p.price)));
    setValues(init);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const byCategory = useMemo(() => {
    return products.reduce<Record<string, Product[]>>((acc, p) => {
      (acc[p.category] ||= []).push(p);
      return acc;
    }, {});
  }, [products]);

  function applyToCategory(category: string) {
    const raw = categoryInput[category];
    if (!raw) return;
    const price = parseInt(raw.replace(/\D/g, ""), 10);
    if (isNaN(price)) return;
    setValues((v) => {
      const next = { ...v };
      (byCategory[category] || []).forEach((p) => (next[p.id] = String(price)));
      return next;
    });
  }

  const dirty = products.some((p) => (parseInt(values[p.id] || "0", 10) || 0) !== p.price);

  async function save() {
    setSaving(true);
    try {
      const changed = products
        .filter((p) => (parseInt(values[p.id] || "0", 10) || 0) !== p.price)
        .map((p) => ({ id: p.id, price: parseInt(values[p.id] || "0", 10) || 0 }));
      await callApi("updateProducts", { products: changed });
      await load();
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pb-24">
      <h1 className="font-display text-2xl uppercase mb-1">Catalog</h1>
      <p className="text-onyx-mute text-sm mb-4">
        Website prices, synced with your <code>_Products</code> sheet. Set a price for a whole
        category, then fine-tune individual products below it if needed.
      </p>

      {loading ? (
        <p className="text-onyx-mute text-sm">Loading…</p>
      ) : (
        Object.entries(byCategory).map(([cat, items]) => (
          <div key={cat} className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs text-onyx-mute uppercase tracking-wide">{cat}</h2>
              <div className="flex items-center gap-1.5">
                <input
                  value={categoryInput[cat] ?? ""}
                  onChange={(e) =>
                    setCategoryInput((s) => ({ ...s, [cat]: e.target.value.replace(/\D/g, "") }))
                  }
                  placeholder="Rs. for all"
                  inputMode="numeric"
                  className="w-24 bg-onyx-surface2 border border-onyx-border rounded-lg px-2 py-1 text-xs text-right outline-none focus:border-onyx-red"
                />
                <button
                  onClick={() => applyToCategory(cat)}
                  disabled={!categoryInput[cat]}
                  className="text-xs bg-onyx-surface2 border border-onyx-border rounded-lg px-2.5 py-1 disabled:opacity-30"
                >
                  Apply to all
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              {items.map((p) => {
                const changed = (parseInt(values[p.id] || "0", 10) || 0) !== p.price;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 border ${
                      changed ? "border-onyx-amber bg-onyx-amber/5" : "border-onyx-border bg-onyx-surface"
                    }`}
                  >
                    <span className="text-sm truncate pr-2">{p.name}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs text-onyx-mute">Rs.</span>
                      <input
                        value={values[p.id] ?? ""}
                        onChange={(e) =>
                          setValues((v) => ({ ...v, [p.id]: e.target.value.replace(/\D/g, "") }))
                        }
                        inputMode="numeric"
                        className="w-20 text-right bg-onyx-surface2 border border-onyx-border rounded-lg px-2 py-1 text-sm outline-none focus:border-onyx-red"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}

      {!loading && (
        <div className="fixed bottom-0 left-0 right-0 px-4 py-4 bg-onyx-black border-t border-onyx-border safe-bottom">
          <button
            onClick={save}
            disabled={saving || !dirty}
            className="w-full bg-onyx-red text-white font-semibold rounded-xl py-3.5 disabled:opacity-40"
          >
            {saving
              ? "Saving…"
              : justSaved
              ? "Saved ✓"
              : dirty
              ? "Save price changes"
              : "No changes to save"}
          </button>
        </div>
      )}
    </div>
  );
}
