"use client";

import { openDB, DBSchema, IDBPDatabase } from "idb";
import type { EventRecord, Product, SaleRecord, StockAllocation } from "./types";

interface OnyxDB extends DBSchema {
  sales: {
    key: string; // refNo
    value: SaleRecord;
    indexes: { "by-synced": number; "by-event": string };
  };
  events: {
    key: string;
    value: EventRecord;
  };
  products: {
    key: string;
    value: Product;
  };
  allocations: {
    key: string; // `${eventId}__${productId}`
    value: StockAllocation;
    indexes: { "by-event": string };
  };
  meta: {
    key: string;
    value: any;
  };
}

let dbPromise: Promise<IDBPDatabase<OnyxDB>> | null = null;

export function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<OnyxDB>("onyx-events-pos", 1, {
      upgrade(db) {
        const sales = db.createObjectStore("sales", { keyPath: "refNo" });
        sales.createIndex("by-synced", "synced" as any);
        sales.createIndex("by-event", "eventId");

        db.createObjectStore("events", { keyPath: "id" });
        db.createObjectStore("products", { keyPath: "id" });

        const alloc = db.createObjectStore("allocations", { keyPath: "key" });
        alloc.createIndex("by-event", "eventId");

        db.createObjectStore("meta");
      },
    });
  }
  return dbPromise;
}

// ---------- Sales (offline queue) ----------

export async function queueSale(sale: SaleRecord) {
  const db = await getDB();
  await db.put("sales", sale);
}

export async function getUnsyncedSales(): Promise<SaleRecord[]> {
  const db = await getDB();
  const all = await db.getAll("sales");
  return all.filter((s) => !s.synced);
}

export async function markSaleSynced(refNo: string) {
  const db = await getDB();
  const sale = await db.get("sales", refNo);
  if (sale) {
    sale.synced = true;
    await db.put("sales", sale);
  }
}

export async function bumpSyncAttempt(refNo: string) {
  const db = await getDB();
  const sale = await db.get("sales", refNo);
  if (sale) {
    sale.syncAttempts += 1;
    await db.put("sales", sale);
  }
}

export async function getSalesForEvent(eventId: string): Promise<SaleRecord[]> {
  const db = await getDB();
  return db.getAllFromIndex("sales", "by-event", eventId);
}

export async function getAllSales(): Promise<SaleRecord[]> {
  const db = await getDB();
  return db.getAll("sales");
}

// ---------- Cached reference data (events, products, allocations) ----------
// These are cached locally so the POS screen works fully offline once
// an event has been opened at least once on this device.

export async function cacheEvents(events: EventRecord[]) {
  const db = await getDB();
  const tx = db.transaction("events", "readwrite");
  for (const e of events) await tx.store.put(e);
  await tx.done;
}

export async function getCachedEvents(): Promise<EventRecord[]> {
  const db = await getDB();
  return db.getAll("events");
}

export async function cacheProducts(products: Product[]) {
  const db = await getDB();
  const tx = db.transaction("products", "readwrite");
  for (const p of products) await tx.store.put(p);
  await tx.done;
}

export async function getCachedProducts(): Promise<Product[]> {
  const db = await getDB();
  return db.getAll("products");
}

export async function cacheAllocations(eventId: string, allocs: StockAllocation[]) {
  const db = await getDB();
  const tx = db.transaction("allocations", "readwrite");
  for (const a of allocs) await tx.store.put({ ...a, key: `${a.eventId}__${a.productId}` } as any);
  await tx.done;
}

export async function getCachedAllocations(eventId: string): Promise<StockAllocation[]> {
  const db = await getDB();
  return db.getAllFromIndex("allocations", "by-event", eventId);
}

/** Apply a locally-queued (not-yet-synced) sale's quantities to cached
 * allocations so tiles reflect remaining stock immediately, offline. */
export async function applyLocalSaleToAllocations(sale: SaleRecord) {
  const db = await getDB();
  const tx = db.transaction("allocations", "readwrite");
  for (const line of sale.lines) {
    const key = `${sale.eventId}__${line.productId}`;
    const existing = await tx.store.get(key);
    if (existing) {
      existing.sold += line.qty;
      await tx.store.put(existing);
    }
  }
  await tx.done;
}

// ---------- Session / current event ----------

export async function setMeta(key: string, value: any) {
  const db = await getDB();
  await db.put("meta", value, key);
}

export async function getMeta<T = any>(key: string): Promise<T | undefined> {
  const db = await getDB();
  return db.get("meta", key);
}
