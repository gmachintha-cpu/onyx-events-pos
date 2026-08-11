"use client";

import { useState } from "react";
import { formatLKR } from "@/lib/format";

interface Props {
  name: string;
  price: number;
  originalPrice: number;
  remaining: number;
  qtyInCart: number;
  image?: string;
  onAdd: () => void;
}

// Deterministic accent color per product when there's no photo yet, so
// tiles stay visually distinct instead of all showing the same gray block.
const FALLBACK_HUES = ["#7a1016", "#8a5a12", "#1a5c3a", "#1a3a5c", "#5c1a5c", "#5c4a1a"];
function fallbackColor(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return FALLBACK_HUES[hash % FALLBACK_HUES.length];
}

export default function ProductTile({
  name,
  price,
  originalPrice,
  remaining,
  qtyInCart,
  image,
  onAdd,
}: Props) {
  const [imgFailed, setImgFailed] = useState(false);
  const discounted = price < originalPrice;
  const low = remaining > 0 && remaining <= 5;
  const showImage = Boolean(image) && !imgFailed;

  return (
    <button
      onClick={onAdd}
      disabled={remaining <= 0}
      className="relative flex flex-col text-left bg-onyx-surface border border-onyx-border rounded-2xl overflow-hidden active:scale-[0.97] transition disabled:opacity-30 disabled:active:scale-100"
    >
      {qtyInCart > 0 && (
        <span className="absolute top-1.5 right-1.5 z-10 bg-onyx-red text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center ring-2 ring-onyx-black">
          {qtyInCart}
        </span>
      )}

      <div
        className="w-full aspect-square max-h-40 flex items-center justify-center bg-onyx-surface2 p-2.5"
        style={!showImage ? { backgroundColor: fallbackColor(name) } : undefined}
      >
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={name}
            className="w-full h-full object-contain"
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span className="font-display text-3xl text-white/70 uppercase">{name.trim()[0]}</span>
        )}
      </div>

      <div className="flex flex-col justify-between p-3 flex-1">
        <span className="font-display text-[14px] leading-tight uppercase tracking-wide line-clamp-2 mb-1.5">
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
      </div>
    </button>
  );
}
