"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import ProductTile from "@/components/ProductTile";
import SyncBadge from "@/components/SyncBadge";
import {
  getCachedProducts,
  getCachedEvents,
  getCachedAllocations,
  cacheAllocations,
  cacheEvents,
  cacheProducts,
  queueSale,
  applyLocalSaleToAllocations,
} from "@/lib/db";
import { callApi } from "@/lib/api";
import { flushQueue } from "@/lib/sync";
import { effectivePrice, computeCartTotals } from "@/lib/pricing";
import { PRODUCT_IMAGES } from "@/lib/productImages";
import { formatLKR, getDeviceId, makeSaleRef } from "@/lib/format";
import { buildInvoicePDF, invoiceFileName } from "@/lib/invoice";
import type {
  Product,
  EventRecord,
  StockAllocation,
  CartLine,
  PaymentMethod,
  InvoiceDelivery,
  SaleRecord,
} from "@/lib/types";

type View = "shop" | "cart" | "checkout" | "success";

export default function POSPage() {
  const router = useRouter();
  const [event, setEvent] = useState<EventRecord | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [allocations, setAllocations] = useState<StockAllocation[]>([]);
  const [category, setCategory] = useState<string>("All");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [view, setView] = useState<View>("shop");
  const [staffName, setStaffName] = useState("");
  const [lastSale, setLastSale] = useState<SaleRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = localStorage.getItem("onyx_current_event");
    if (!id) {
      router.push("/events");
      return;
    }
    setStaffName(localStorage.getItem("onyx_staff_name") || "Admin");
    load(id);
    // Periodic quiet refresh - picks up admin changes (stock, tiles,
    // discounts) made mid-event without staff needing to leave the screen.
    const interval = setInterval(() => load(id, true), 45000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function load(id: string, silent = false) {
    if (!silent) setLoading(true);
    const [prods, events, allocs] = await Promise.all([
      getCachedProducts(),
      getCachedEvents(),
      getCachedAllocations(id),
    ]);
    if (!silent) {
      setProducts(prods);
      setEvent(events.find((e) => e.id === id) || null);
      setAllocations(allocs);
      setLoading(false);
    }

    // Background refresh if online - the event record (tiles, discount)
    // and product catalog only ever came from a one-time cache before,
    // so admin changes (tiles, discounts, prices) never showed up here
    // until the cache happened to be repopulated some other way. Now this
    // always tries a live refresh, same as stock already did.
    try {
      const data = await callApi("bootstrap");
      if (data.events) {
        await cacheEvents(data.events);
        const fresh = data.events.find((e: EventRecord) => e.id === id);
        if (fresh) setEvent(fresh);
      }
      if (data.products) {
        await cacheProducts(data.products);
        setProducts(data.products);
      }
    } catch {
      /* stay on cached data */
    }

    try {
      const data = await callApi("getEventStock", { eventId: id });
      if (data.allocations) {
        await cacheAllocations(id, data.allocations);
        setAllocations(data.allocations);
      }
    } catch {
      /* stay on cached data */
    }
  }

  const remainingByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of allocations) map.set(a.productId, a.allocated - a.sold);
    return map;
  }, [allocations]);

  const tileProducts = useMemo(() => {
    if (!event) return [];
    const ids = new Set(event.tileProductIds);
    return products.filter((p) => ids.has(p.id) && (remainingByProduct.get(p.id) ?? 0) > 0);
  }, [products, event, remainingByProduct]);

  const categories = useMemo(() => {
    const set = new Set(tileProducts.map((p) => p.category));
    return ["All", ...Array.from(set)];
  }, [tileProducts]);

  const visibleProducts = useMemo(
    () => (category === "All" ? tileProducts : tileProducts.filter((p) => p.category === category)),
    [tileProducts, category]
  );

  const cartQtyOf = (productId: string) => cart.find((l) => l.productId === productId)?.qty || 0;

  function addToCart(p: Product) {
    const remaining = remainingByProduct.get(p.id) ?? 0;
    const inCart = cartQtyOf(p.id);
    if (inCart >= remaining) return;
    const unitPrice = effectivePrice(p, event?.discount);
    setCart((prev) => {
      const existing = prev.find((l) => l.productId === p.id);
      if (existing) {
        return prev.map((l) => (l.productId === p.id ? { ...l, qty: l.qty + 1 } : l));
      }
      return [...prev, { productId: p.id, name: p.name, unitPrice, originalPrice: p.price, qty: 1 }];
    });
  }

  function changeQty(productId: string, delta: number) {
    setCart((prev) => {
      const next = prev
        .map((l) => (l.productId === productId ? { ...l, qty: l.qty + delta } : l))
        .filter((l) => l.qty > 0);
      return next;
    });
  }

  const totals = computeCartTotals(cart);
  const cartCount = cart.reduce((s, l) => s + l.qty, 0);

  async function completeSale(
    payment: PaymentMethod,
    delivery: InvoiceDelivery,
    customerName: string,
    phone: string,
    email: string
  ) {
    if (!event) return;
    const deviceId = getDeviceId();
    const sale: SaleRecord = {
      refNo: makeSaleRef(event.id, deviceId),
      eventId: event.id,
      eventName: event.name,
      staffName,
      customerName: customerName || undefined,
      phone: phone || undefined,
      email: email || undefined,
      lines: cart,
      subtotal: totals.subtotal,
      discountType: event.discount?.type || "none",
      discountAmount: totals.discountAmount,
      total: totals.total,
      paymentMethod: payment,
      invoiceDelivery: delivery,
      createdAt: new Date().toISOString(),
      deviceId,
      synced: false,
      syncAttempts: 0,
    };

    await queueSale(sale);
    await applyLocalSaleToAllocations(sale);
    const fresh = await getCachedAllocations(event.id);
    setAllocations(fresh);
    setLastSale(sale);
    setView("success");
    setCart([]);
    flushQueue();

    if (delivery !== "Skip") {
      await deliverInvoice(sale, delivery);
    }
  }

  async function deliverInvoice(sale: SaleRecord, delivery: InvoiceDelivery) {
    const doc = buildInvoicePDF(sale);

    if (delivery === "PDF") {
      doc.save(invoiceFileName(sale));
      return;
    }

    if (delivery === "WhatsApp") {
      if (!sale.phone) {
        doc.save(invoiceFileName(sale));
        return;
      }
      try {
        const base64 = doc.output("datauristring").split(",")[1];
        const data = await callApi("uploadInvoicePDF", { refNo: sale.refNo, pdfBase64: base64 });
        const link = data.url;
        const msg = link
          ? `Hi! Here's your Onyx Nutrition invoice ${sale.refNo} for ${formatLKR(sale.total)}: ${link}`
          : `Hi! Here's your Onyx Nutrition invoice ${sale.refNo} for ${formatLKR(sale.total)}. (PDF downloading now - please attach it here.)`;
        if (!link) doc.save(invoiceFileName(sale));
        window.open(`https://wa.me/${sale.phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`, "_blank");
      } catch {
        // Drive upload failed (e.g. GAS not configured) - fall back to a
        // plain download + prefilled chat with no link.
        doc.save(invoiceFileName(sale));
        const msg = `Hi! Here's your Onyx Nutrition invoice ${sale.refNo} for ${formatLKR(sale.total)}. (Please attach the PDF just downloaded.)`;
        window.open(`https://wa.me/${sale.phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`, "_blank");
      }
      return;
    }

    if (delivery === "Email") {
      if (!sale.email) {
        doc.save(invoiceFileName(sale));
        return;
      }
      try {
        const base64 = doc.output("datauristring").split(",")[1];
        const res = await fetch("/api/invoice/email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: sale.email,
            subject: `Your Onyx Nutrition Invoice - ${sale.refNo}`,
            text: `Hi! Please find your invoice attached. Total: ${formatLKR(sale.total)}. Thank you for your purchase!`,
            pdfBase64: base64,
            filename: invoiceFileName(sale),
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || "Email send failed");
        }
      } catch {
        // Email sending not configured yet, or failed - fall back to download
        // + a mailto draft so staff can still get it to the customer.
        doc.save(invoiceFileName(sale));
        window.open(
          `mailto:${encodeURIComponent(sale.email)}?subject=${encodeURIComponent(
            "Onyx Nutrition Invoice " + sale.refNo
          )}&body=${encodeURIComponent("Please find your invoice attached (just downloaded).")}`,
          "_blank"
        );
      }
    }
  }

  if (loading || !event) {
    return (
      <div className="min-h-screen flex items-center justify-center text-onyx-mute">
        Loading event…
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col safe-top">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-onyx-border">
        <div>
          <p className="font-display uppercase text-lg leading-tight">{event.name}</p>
          <button
            onClick={() => router.push("/events")}
            className="text-xs text-onyx-mute underline underline-offset-2"
          >
            Switch event
          </button>
        </div>
        <div className="flex items-center gap-2">
          <SyncBadge />
        </div>
      </header>

      {/* Category chips */}
      <div className="flex gap-2 overflow-x-auto px-4 pt-3 pb-1.5 no-scrollbar">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-sm font-medium border ${
              category === c
                ? "bg-onyx-red border-onyx-red text-white"
                : "border-onyx-border text-onyx-mute"
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      <p className="px-4 pb-2 text-[11px] text-onyx-mute">
        Tap to add &middot; hold a tile to remove one
      </p>

      {/* Tiles */}
      <main className="flex-1 overflow-y-auto px-4 pb-32">
        {visibleProducts.length === 0 ? (
          <EmptyTilesMessage
            eventName={event.name}
            tileCount={event.tileProductIds.length}
            allocatedWithStockCount={tileProducts.length}
            categoryFiltered={category !== "All"}
          />
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 max-w-6xl mx-auto">
            {visibleProducts.map((p) => (
              <ProductTile
                key={p.id}
                name={p.name}
                price={effectivePrice(p, event.discount)}
                originalPrice={p.price}
                remaining={remainingByProduct.get(p.id) ?? 0}
                qtyInCart={cartQtyOf(p.id)}
                image={PRODUCT_IMAGES[p.id]}
                onAdd={() => addToCart(p)}
                onRemove={() => changeQty(p.id, -1)}
              />
            ))}
          </div>
        )}
      </main>

      {/* Cart bar */}
      {cartCount > 0 && view === "shop" && (
        <button
          onClick={() => setView("cart")}
          className="fixed bottom-0 left-0 right-0 bg-onyx-red text-white px-5 py-5 min-h-[64px] flex items-center justify-between safe-bottom active:bg-onyx-reddim transition"
        >
          <span className="font-semibold text-base">{cartCount} item{cartCount > 1 ? "s" : ""} in cart</span>
          <span className="font-display text-xl">{formatLKR(totals.total)} &rarr;</span>
        </button>
      )}

      {view === "cart" && (
        <CartSheet
          cart={cart}
          totals={totals}
          onClose={() => setView("shop")}
          onChangeQty={changeQty}
          onCheckout={() => setView("checkout")}
        />
      )}

      {view === "checkout" && (
        <CheckoutSheet
          totals={totals}
          onBack={() => setView("cart")}
          onComplete={completeSale}
        />
      )}

      {view === "success" && lastSale && (
        <SuccessScreen
          sale={lastSale}
          onNewSale={() => setView("shop")}
          onResend={(d) => deliverInvoice(lastSale, d)}
        />
      )}
    </div>
  );
}

function CartSheet({
  cart,
  totals,
  onClose,
  onChangeQty,
  onCheckout,
}: {
  cart: CartLine[];
  totals: { subtotal: number; total: number; discountAmount: number };
  onClose: () => void;
  onChangeQty: (id: string, delta: number) => void;
  onCheckout: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-onyx-black z-20 flex flex-col safe-top safe-bottom">
      <header className="flex items-center justify-between px-4 py-3 border-b border-onyx-border">
        <h2 className="font-display text-xl uppercase">Cart</h2>
        <button onClick={onClose} className="text-onyx-mute text-2xl leading-none">
          &times;
        </button>
      </header>
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {cart.map((l) => (
          <div key={l.productId} className="flex items-center justify-between bg-onyx-surface rounded-xl p-4 min-h-[76px]">
            <div className="min-w-0 pr-2">
              <p className="font-medium truncate">{l.name}</p>
              <p className="text-sm text-onyx-mute">{formatLKR(l.unitPrice)} each</p>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <button
                onClick={() => onChangeQty(l.productId, -1)}
                className="w-10 h-10 rounded-full bg-onyx-surface2 text-xl"
              >
                &minus;
              </button>
              <span className="w-5 text-center text-lg">{l.qty}</span>
              <button
                onClick={() => onChangeQty(l.productId, 1)}
                className="w-10 h-10 rounded-full bg-onyx-surface2 text-xl"
              >
                +
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="px-4 py-4 border-t border-onyx-border space-y-1.5">
        <Row label="Subtotal" value={formatLKR(totals.subtotal)} />
        {totals.discountAmount > 0 && (
          <Row label="Discount" value={"- " + formatLKR(totals.discountAmount)} accent />
        )}
        <Row label="Total" value={formatLKR(totals.total)} bold />
        <button
          onClick={onCheckout}
          disabled={cart.length === 0}
          className="w-full bg-onyx-red text-white font-semibold rounded-xl py-3.5 mt-3 disabled:opacity-40"
        >
          Checkout
        </button>
      </div>
    </div>
  );
}

function CheckoutSheet({
  totals,
  onBack,
  onComplete,
}: {
  totals: { subtotal: number; total: number; discountAmount: number };
  onBack: () => void;
  onComplete: (
    payment: PaymentMethod,
    delivery: InvoiceDelivery,
    customerName: string,
    phone: string,
    email: string
  ) => void;
}) {
  const [payment, setPayment] = useState<PaymentMethod>("Cash");
  const [delivery, setDelivery] = useState<InvoiceDelivery>("Skip");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const payments: PaymentMethod[] = ["Cash", "Card", "Bank Transfer", "QR"];
  const deliveries: InvoiceDelivery[] = ["Skip", "PDF", "WhatsApp", "Email"];

  return (
    <div className="fixed inset-0 bg-onyx-black z-20 flex flex-col safe-top safe-bottom">
      <header className="flex items-center gap-3 px-4 py-3 border-b border-onyx-border">
        <button onClick={onBack} className="text-onyx-mute text-xl">
          &larr;
        </button>
        <h2 className="font-display text-xl uppercase">Checkout</h2>
      </header>
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        <div>
          <p className="text-xs text-onyx-mute uppercase tracking-wide mb-2">Total due</p>
          <p className="font-display text-3xl">{formatLKR(totals.total)}</p>
        </div>

        <div>
          <p className="text-xs text-onyx-mute uppercase tracking-wide mb-2">Payment method</p>
          <div className="grid grid-cols-2 gap-2">
            {payments.map((p) => (
              <button
                key={p}
                onClick={() => setPayment(p)}
                className={`py-3 rounded-xl border text-sm font-medium ${
                  payment === p ? "bg-onyx-red border-onyx-red text-white" : "border-onyx-border text-onyx-mute"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs text-onyx-mute uppercase tracking-wide mb-2">Invoice</p>
          <div className="grid grid-cols-4 gap-2">
            {deliveries.map((d) => (
              <button
                key={d}
                onClick={() => setDelivery(d)}
                className={`py-3 rounded-xl border text-xs font-medium ${
                  delivery === d ? "bg-onyx-red border-onyx-red text-white" : "border-onyx-border text-onyx-mute"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {(delivery === "WhatsApp" || delivery === "Email") && (
          <div className="space-y-3">
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer name (optional)"
              className="w-full bg-onyx-surface border border-onyx-border rounded-xl px-4 py-3 text-base outline-none focus:border-onyx-red"
            />
            {delivery === "WhatsApp" && (
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone (e.g. 9477xxxxxxx)"
                inputMode="tel"
                className="w-full bg-onyx-surface border border-onyx-border rounded-xl px-4 py-3 text-base outline-none focus:border-onyx-red"
              />
            )}
            {delivery === "Email" && (
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@email.com"
                inputMode="email"
                type="email"
                className="w-full bg-onyx-surface border border-onyx-border rounded-xl px-4 py-3 text-base outline-none focus:border-onyx-red"
              />
            )}
          </div>
        )}
      </div>
      <div className="px-4 py-4 border-t border-onyx-border">
        <button
          onClick={async () => {
            setSubmitting(true);
            await onComplete(payment, delivery, customerName, phone, email);
          }}
          disabled={submitting}
          className="w-full bg-onyx-red text-white font-semibold rounded-xl py-3.5 disabled:opacity-40"
        >
          {submitting ? "Completing…" : `Complete Sale · ${formatLKR(totals.total)}`}
        </button>
      </div>
    </div>
  );
}

function SuccessScreen({
  sale,
  onNewSale,
  onResend,
}: {
  sale: SaleRecord;
  onNewSale: () => void;
  onResend: (d: InvoiceDelivery) => void;
}) {
  return (
    <div className="fixed inset-0 bg-onyx-black z-20 flex flex-col items-center justify-center px-6 safe-top safe-bottom">
      <div className="w-16 h-16 rounded-full bg-onyx-green/15 flex items-center justify-center mb-4">
        <span className="text-onyx-green text-3xl">&#10003;</span>
      </div>
      <p className="font-display text-2xl uppercase mb-1">Sale complete</p>
      <p className="text-onyx-mute text-sm mb-6">{sale.refNo}</p>
      <p className="font-display text-4xl mb-8">{formatLKR(sale.total)}</p>

      <div className="grid grid-cols-3 gap-2 w-full max-w-xs mb-8">
        <button
          onClick={() => onResend("PDF")}
          className="py-3 rounded-xl border border-onyx-border text-sm text-onyx-mute"
        >
          PDF
        </button>
        <button
          onClick={() => onResend("WhatsApp")}
          className="py-3 rounded-xl border border-onyx-border text-sm text-onyx-mute"
        >
          WhatsApp
        </button>
        <button
          onClick={() => onResend("Email")}
          className="py-3 rounded-xl border border-onyx-border text-sm text-onyx-mute"
        >
          Email
        </button>
      </div>

      <button
        onClick={onNewSale}
        className="w-full max-w-xs bg-onyx-red text-white font-semibold rounded-xl py-3.5"
      >
        New Sale
      </button>
    </div>
  );
}

function EmptyTilesMessage({
  eventName,
  tileCount,
  allocatedWithStockCount,
  categoryFiltered,
}: {
  eventName: string;
  tileCount: number;
  allocatedWithStockCount: number;
  categoryFiltered: boolean;
}) {
  if (tileCount === 0) {
    return (
      <div className="text-center text-onyx-mute mt-16 px-6">
        <p className="mb-1">No tiles have been chosen for this event yet.</p>
        <p className="text-sm">
          In Admin &rarr; Events &rarr; {eventName} &rarr; <b>Tiles</b>, pick products and tap
          Save tiles.
        </p>
      </div>
    );
  }
  if (allocatedWithStockCount === 0) {
    return (
      <div className="text-center text-onyx-mute mt-16 px-6">
        <p className="mb-1">Tiles are chosen, but none have stock allocated yet.</p>
        <p className="text-sm">
          In Admin &rarr; Events &rarr; {eventName} &rarr; <b>Stock</b>, enter quantities and tap
          Save stock allocation.
        </p>
      </div>
    );
  }
  if (categoryFiltered) {
    return (
      <p className="text-center text-onyx-mute mt-16">No products in this category. Try &ldquo;All&rdquo;.</p>
    );
  }
  return <p className="text-center text-onyx-mute mt-16">No products available.</p>;
}

function Row({ label, value, bold, accent }: { label: string; value: string; bold?: boolean; accent?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "font-display text-lg" : "text-sm"} ${accent ? "text-onyx-red" : ""}`}>
      <span className={bold ? "" : "text-onyx-mute"}>{label}</span>
      <span>{value}</span>
    </div>
  );
}
