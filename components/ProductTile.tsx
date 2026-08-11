"use client";

import { formatLKR } from "@/lib/format";

interface Props {
  name: string;
  price: number;
  originalPrice: number;
  remaining: number;
  qtyInCart: number;
  onAdd: () => void;
}

export default function ProductTile({ name, price, originalPrice, remaining, qtyInCart, onAdd }: Props) {
  const discounted = price < originalPrice;
  const low = remaining > 0 && remaining <= 5;

  return (
    <button
      onClick={onAdd}
      disabled={remaining <= 0}
      className="relative flex flex-col justify-between text-left bg-onyx-surface border border-onyx-border rounded-2xl p-3.5 h-32 active:scale-[0.97] transition disabled:opacity-30 disabled:active:scale-100"
    >
      {qtyInCart > 0 && (
        <span className="absolute -top-2 -right-2 bg-onyx-red text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center ring-2 ring-onyx-black">
          {qtyInCart}
        </span>
      )}
      <span className="font-display text-[15px] leading-tight uppercase tracking-wide line-clamp-2">
        {name}
      </span>
      <div className="flex items-end justify-between">
        <div>
          {discounted && (
            <span className="block text-[11px] text-onyx-mute line-through">
              {formatLKR(originalPrice)}
            </span>
          )}
          <span className={`font-semibold ${discounted ? "text-onyx-amber" : "text-onyx-white"}`}>
            {formatLKR(price)}
          </span>
        </div>
        {low && <span className="text-[10px] text-onyx-amber">{remaining} left</span>}
      </div>
    </button>
  );
}
