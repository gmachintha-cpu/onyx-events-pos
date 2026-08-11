import type { EventDiscountConfig, Product, CartLine } from "./types";

/** Effective per-unit price for a product at this event, after applying
 * either an overall % discount or a specific product price override. */
export function effectivePrice(product: Product, discount: EventDiscountConfig | undefined): number {
  if (!discount || discount.type === "none") return product.price;
  if (discount.type === "product_override") {
    const override = discount.productOverrides?.find((o) => o.productId === product.id);
    return override ? override.overridePrice : product.price;
  }
  if (discount.type === "overall_percent") {
    const pct = discount.overallPercent || 0;
    return Math.round(product.price * (1 - pct / 100));
  }
  return product.price;
}

export function computeCartTotals(lines: CartLine[]) {
  const subtotal = lines.reduce((sum, l) => sum + l.originalPrice * l.qty, 0);
  const total = lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
  const discountAmount = Math.max(0, subtotal - total);
  return { subtotal, total, discountAmount };
}
