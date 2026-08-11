/**
 * Maps a product's ID (from _Products sheet) to its image path under
 * /public/products/. Product IDs are the slugs used everywhere else in the
 * app (e.g. "p-bchoco") - see lib/seed.ts for the full list matching your
 * current catalog.
 *
 * To add images: drop the files in public/products/, then add one line
 * per product here. A product with no entry just shows its fallback
 * colored initial instead of a photo - nothing breaks if this is empty
 * or only partially filled in.
 *
 * Example once filled in:
 *   "p-bchoco": "/products/bchoco.jpg",
 *   "p-hpo": "/products/hp-oats.jpg",
 */
export const PRODUCT_IMAGES: Record<string, string> = {
  // (empty until images are provided)
};
