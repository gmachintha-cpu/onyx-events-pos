// Core domain types for Onyx Events POS

export type PaymentMethod = "Cash" | "Card" | "Bank Transfer" | "QR";

export type InvoiceDelivery = "PDF" | "WhatsApp" | "Email" | "Skip";

export type DiscountType = "none" | "overall_percent" | "product_override";

export interface EventProductOverride {
  productId: string;
  overridePrice: number; // discounted price for this event
}

export interface EventDiscountConfig {
  type: DiscountType;
  overallPercent?: number; // e.g. 10 for 10% off everything
  productOverrides?: EventProductOverride[]; // specific product -> new price
}

export interface EventRecord {
  id: string; // EVT-DDMMYY-01
  name: string;
  date: string; // YYYY-MM-DD
  status: "draft" | "active" | "closed";
  createdAt: string;
  closedAt?: string;
  discount: EventDiscountConfig;
  tileProductIds: string[]; // curated products to show for this event (admin picks from allocated stock)
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number; // base/website price, LKR
  sku?: string;
  imageColor?: string; // fallback tile color if no image
}

export interface StockAllocation {
  eventId: string;
  productId: string;
  allocated: number; // running total allocated (can be adjusted mid-event via add/remove)
  sold: number; // computed from synced sales, cached locally
}

export interface CartLine {
  productId: string;
  name: string;
  unitPrice: number; // after event discount applied
  originalPrice: number;
  qty: number;
}

export interface SaleRecord {
  refNo: string; // local unique ref: EVT-...-DEVICEID-TIMESTAMP
  eventId: string;
  eventName: string;
  staffName: string;
  customerName?: string;
  phone?: string;
  email?: string;
  lines: CartLine[];
  subtotal: number;
  discountType: DiscountType;
  discountAmount: number;
  total: number;
  paymentMethod: PaymentMethod;
  invoiceDelivery: InvoiceDelivery;
  createdAt: string; // ISO
  deviceId: string;
  synced: boolean;
  syncAttempts: number;
}

export interface ReconciliationRow {
  productId: string;
  productName: string;
  allocated: number;
  sold: number;
  remaining: number;
}
