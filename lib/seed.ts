import type { Product } from "./types";

// Mirrors your real product catalog (website prices, per your instruction).
// This is only used when GAS_EVENTS_URL isn't configured yet (demo mode) -
// once connected, live data comes from the _Products tab in your sheet.
export const SEED_PRODUCTS: Product[] = [
  { id: "p-bchoco", name: "P/BP-Sup- BChoco", category: "Protein Powder", price: 9800, sku: "40031216" },
  { id: "p-ccvanilla", name: "P/BP-Sup- CCVanilla", category: "Protein Powder", price: 9800, sku: "40031217" },
  { id: "p-mango", name: "P/BP-Sup- Mango", category: "Protein Powder", price: 9800, sku: "40031313" },
  { id: "p-bchoco-sachet", name: "P/BP-Sup-BChoco-Sachet", category: "Sachets", price: 700, sku: "40031235" },
  { id: "p-ccvanilla-sachet", name: "P/BP-Sup-CCVanill-Sachet", category: "Sachets", price: 700, sku: "40031236" },
  { id: "p-mango-sachet", name: "P/BP-Sup-Mango-Sachet", category: "Sachets", price: 700, sku: "40031275" },
  { id: "p-hpo", name: "H/P Oats", category: "Oats", price: 1200, sku: "40031219" },
  { id: "p-pb-coffee", name: "Protein Balls - Coffee", category: "Protein Balls", price: 490, sku: "40031268" },
  { id: "p-pb-chocolate", name: "Protein Balls - Chocolate", category: "Protein Balls", price: 490, sku: "40031269" },
  { id: "p-creatine-unflavored", name: "Creatine-Unflavored", category: "Creatine", price: 5000, sku: "40031261" },
  { id: "p-creatine-lemon", name: "Creatine-Lemon", category: "Creatine", price: 5000, sku: "40031259" },
  { id: "p-creatine-watermelon", name: "Creatine-Watemelon", category: "Creatine", price: 5000, sku: "40031260" },
  { id: "p-shaker", name: "Shaker", category: "Accessories", price: 3000, sku: "50007271" },
  { id: "p-gymbag", name: "Gym Bag", category: "Accessories", price: 12000, sku: "50007272" },
  { id: "p-scoopertag", name: "Scooper tag", category: "Accessories", price: 1000, sku: "50007155" },
  { id: "p-towels", name: "Towels (1 pair)", category: "Accessories", price: 1000, sku: "50007181" },
  { id: "p-bliss-caramel", name: "Bliss Balls - Salted Caramel", category: "Bliss Balls", price: 300, sku: "40031264" },
  { id: "p-bliss-choco", name: "Bliss Balls - Choco Blast", category: "Bliss Balls", price: 300, sku: "40031262" },
  { id: "p-bliss-tutti", name: "Bliss Balls - Tutti Frutti", category: "Bliss Balls", price: 300, sku: "40031263" },
  { id: "p-hpo-spicyramen", name: "HPO - Spicy Ramen", category: "Oats", price: 1300 },
  { id: "p-hpo-masalatwist", name: "HPO - Masala Twist", category: "Oats", price: 1300 },
  { id: "p-yeast-icedcoffee", name: "Yeast Protein - Iced Coffee", category: "Yeast Protein", price: 9800 },
  { id: "p-yeast-chocolate", name: "Yeast Protein - Chocolate", category: "Yeast Protein", price: 9800 },
  { id: "p-electrolytes-lemon", name: "Eletrolytes - Lemon", category: "Electrolytes", price: 500, sku: "40031329" },
  { id: "p-electrolytes-mango", name: "Eletrolytes - Mango", category: "Electrolytes", price: 500, sku: "40031328" },
  { id: "p-electrolytes-orange", name: "Eletrolytes - Orange", category: "Electrolytes", price: 500, sku: "40031326" },
  { id: "p-electrolytes-berry", name: "Eletrolytes - Berry", category: "Electrolytes", price: 500, sku: "40031327" },
  { id: "p-bcaa", name: "BCAA", category: "BCAA", price: 5000, sku: "40031324" },
  { id: "p-preworkout", name: "Preworkout", category: "Pre-Workout", price: 5000, sku: "40031325" },
  { id: "p-eletronyts", name: "Eletronyts", category: "Electrolytes", price: 600 },
  { id: "p-eletroflyts", name: "Eletroflyts", category: "Electrolytes", price: 600 },
  { id: "p-electrolytes-experience", name: "Eletrolytes - Experience Pack", category: "Electrolytes", price: 500, sku: "40031327" },
];

export const CATEGORY_ORDER = [
  "Protein Powder",
  "Sachets",
  "Oats",
  "Yeast Protein",
  "Creatine",
  "Protein Balls",
  "Bliss Balls",
  "Electrolytes",
  "BCAA",
  "Pre-Workout",
  "Accessories",
];
