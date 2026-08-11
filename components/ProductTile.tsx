"use client";

import { useRef, useState } from "react";
import { formatLKR } from "@/lib/format";

interface Props {
  name: string;
  price: number;
  originalPrice: number;
  remaining: number;
  qtyInCart: number;
  image?: string;
  onAdd: () => void;
  onRemove: () => void;
}

// Deterministic accent color per product when there's no photo yet, so
// fallback tiles stay visually distinct instead of all showing the same block.
const FALLBACK_HUES = ["#7a1016", "#8a5a12", "#1a5c3a", "#1a3a5c", "#5c1a5c", "#5c4a1a"];
function fallbackColor(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return FALLBACK_HUES[hash % FALLBACK_HUES.length];
}

const LONG_PRESS_MS = 480;

export default function ProductTile({
  name,
  price,
  originalPrice,
  remaining,
  qtyInCart,
  image,
  onAdd,
  onRemove,
}: Props) {
  const [imgFailed, setImgFailed] = useState(false);
  const [pressing, setPressing] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFiredRef = useRef(false);

  const discounted = price < originalPrice;
  const low = remaining > 0 && remaining <= 5;
  const showImage = Boolean(image) && !imgFailed;

  function startPress() {
    longPressFiredRef.current = false;
    setPressing(true);
    timerRef.current = setTimeout(() => {
      longPressFiredRef.current = true;
      setPressing(false);
      if (qtyInCart > 0 && navigator.vibrate) navigator.vibrate(15);
      if (qtyInCart > 0) onRemove();
    }, LONG_PRESS_MS);
  }

  function endPress() {
    setPressing(false);
    if (timerRef.current) clearTimeout(timerRef.current);
  }

  function handleClick() {
    // Suppress the tap-to-add if this click is the tail end of a long press
    if (longPressFiredRef.current) {
      longPressFiredRef.current = false;
      return;
    }
    onAdd();
  }

  return (
    <button
      onClick={handleClick}
      onPointerDown={startPress}
      onPointerUp={endPress}
      onPointerLeave={endPress}
      onContextMenu={(e) => e.preventDefault()}
      disabled={remaining <= 0}
      style={{ touchAction: "manipulation" }}
      className={`relative flex flex-col text-left bg-onyx-surface border rounded-xl overflow-hidden transition disabled:opacity-30 ${
        pressing ? "border-onyx-red scale-[0.96]" : "border-onyx-border"
      }`}
    >
      {qtyInCart > 0 && (
        <span className="absolute top-1 right-1 z-10 bg-onyx-red text-white text-[11px] font-bold rounded-full w-5 h-5 flex items-center justify-center ring-2 ring-onyx-black">
          {qtyInCart}
        </span>
      )}

      <div
        className="w-full aspect-[4/3] flex items-center justify-center bg-white p-1.5"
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
            draggable={false}
          />
        ) : (
          <span className="font-display text-2xl text-white/80 uppercase">{name.trim()[0]}</span>
        )}
      </div>

      <div className="flex flex-col justify-between p-2 flex-1">
        <span className="font-display text-[12.5px] leading-tight uppercase tracking-wide line-clamp-2 mb-1">
          {name}
        </span>
        <div className="flex items-end justify-between">
          <div>
            {discounted && (
              <span className="block text-[10px] text-onyx-mute line-through">
                {formatLKR(originalPrice)}
              </span>
            )}
            <span className={`text-sm font-semibold ${discounted ? "text-onyx-amber" : "text-onyx-white"}`}>
              {formatLKR(price)}
            </span>
          </div>
          {low && <span className="text-[9px] text-onyx-amber">{remaining} left</span>}
        </div>
      </div>
    </button>
  );
}
