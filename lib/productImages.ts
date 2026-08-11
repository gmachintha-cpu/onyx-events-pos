/**
 * Maps a product's ID (from _Products sheet) to its image path under
 * /public/products/. Product IDs are the slugs used everywhere else in the
 * app (e.g. "p-bchoco") - see lib/seed.ts for the full catalog.
 *
 * All images are pre-processed (resized, background-keyed to transparent,
 * compressed) - see /home/claude notes if regenerating. A product with no
 * entry, or one whose file 404s, just shows its fallback colored initial
 * instead of a photo - nothing breaks.
 */
export const PRODUCT_IMAGES: Record<string, string> = {
  "p-bcaa": "/products/p-bcaa.png",
  "p-bchoco-sachet": "/products/p-bchoco-sachet.png",
  "p-bchoco": "/products/p-bchoco.png",
  "p-bliss-caramel": "/products/p-bliss-caramel.png",
  "p-bliss-choco": "/products/p-bliss-choco.png",
  "p-bliss-tutti": "/products/p-bliss-tutti.png",
  "p-ccvanilla-sachet": "/products/p-ccvanilla-sachet.png",
  "p-ccvanilla": "/products/p-ccvanilla.png",
  "p-creatine-lemon": "/products/p-creatine-lemon.png",
  "p-creatine-unflavored": "/products/p-creatine-unflavored.png",
  "p-creatine-watermelon": "/products/p-creatine-watermelon.png",
  "p-electrolytes-berry": "/products/p-electrolytes-berry.png",
  "p-electrolytes-experience": "/products/p-electrolytes-experience.png",
  "p-electrolytes-lemon": "/products/p-electrolytes-lemon.png",
  "p-electrolytes-mango": "/products/p-electrolytes-mango.png",
  "p-electrolytes-orange": "/products/p-electrolytes-orange.png",
  "p-eletroflyts": "/products/p-eletroflyts.png",
  "p-eletronyts": "/products/p-eletronyts.png",
  "p-gymbag": "/products/p-gymbag.png",
  "p-hpo-masalatwist": "/products/p-hpo-masalatwist.png",
  "p-hpo-spicyramen": "/products/p-hpo-spicyramen.png",
  "p-hpo": "/products/p-hpo.png",
  "p-mango-sachet": "/products/p-mango-sachet.png",
  "p-mango": "/products/p-mango.png",
  "p-pb-chocolate": "/products/p-pb-chocolate.png",
  "p-pb-coffee": "/products/p-pb-coffee.png",
  "p-preworkout": "/products/p-preworkout.png",
  "p-scoopertag": "/products/p-scoopertag.png",
  "p-shaker": "/products/p-shaker.png",
  "p-towels": "/products/p-towels.png",
  "p-yeast-chocolate": "/products/p-yeast-chocolate.png",
  "p-yeast-icedcoffee": "/products/p-yeast-icedcoffee.png",
};
