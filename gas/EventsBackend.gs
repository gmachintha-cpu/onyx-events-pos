/**
 * Onyx Events POS - Apps Script backend
 * -------------------------------------
 * Bind this script to a NEW Google Sheet (Extensions > Apps Script), then
 * deploy as a Web App (Deploy > New deployment > Web app, execute as "Me",
 * access "Anyone"). Copy the deployment URL into GAS_EVENTS_URL in Vercel.
 *
 * Sheet tabs this script expects (it will create them on first run via
 * setupSheet() if missing - run that once manually from the editor):
 *
 *   Sales        - one row per sale (see SALES_HEADERS below)
 *   _Events      - one row per event
 *   _Stock       - one row per (event, product) allocation
 *   _Products    - your product catalog (Product ID, Name, Category, Price)
 *
 * Set SHARED_SECRET below to match GAS_EVENTS_SECRET in Vercel so random
 * people can't hit this URL and write to your sheet.
 */

const SHARED_SECRET = "CHANGE_ME_TO_A_LONG_RANDOM_STRING";

const SALES_HEADERS = [
  "Reference No", "Event ID", "Event Name", "Date", "Time", "Staff Name",
  "Customer Name", "Phone", "Email",
  "Product 1", "Qty 1", "Product 2", "Qty 2", "Product 3", "Qty 3",
  "Product 4", "Qty 4", "Product 5", "Qty 5", "Product 6", "Qty 6",
  "Subtotal", "Discount Type", "Discount Amount", "Total Sale",
  "Payment Method", "Invoice Delivery", "Device ID", "Synced At", "Overflow Items",
];

const EVENTS_HEADERS = [
  "Event ID", "Name", "Date", "Status", "Discount Type", "Discount Percent",
  "Discount Overrides JSON", "Tile Product IDs JSON", "Created At", "Closed At",
];

const STOCK_HEADERS = ["Event ID", "Product ID", "Allocated"];

const PRODUCTS_HEADERS = ["Product ID", "Name", "Category", "Price", "SKU"];

// ---------- Web app entry points ----------

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.secret !== SHARED_SECRET) {
      return jsonOut({ ok: false, error: "Unauthorized" });
    }
    const result = route(body.action, body);
    return jsonOut(Object.assign({ ok: true }, result));
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  return jsonOut({ ok: true, message: "Onyx Events POS backend is running." });
}

function route(action, payload) {
  switch (action) {
    case "bootstrap": return actionBootstrap();
    case "getEventStock": return actionGetEventStock(payload.eventId);
    case "createEvent": return actionCreateEvent(payload.name, payload.date);
    case "allocateStock": return actionAllocateStock(payload.eventId, payload.productId, payload.delta);
    case "setEventStock": return actionSetEventStock(payload.eventId, payload.allocations);
    case "updateProducts": return actionUpdateProducts(payload.products);
    case "setEventTiles": return actionSetEventTiles(payload.eventId, payload.tileProductIds);
    case "setDiscount": return actionSetDiscount(payload.eventId, payload.discount);
    case "closeEvent": return actionSetStatus(payload.eventId, "closed");
    case "reopenEvent": return actionSetStatus(payload.eventId, "active");
    case "recordSales": return actionRecordSales(payload.sales);
    case "getReconciliation": return actionGetReconciliation(payload.eventId);
    case "uploadInvoicePDF": return actionUploadInvoicePDF(payload.refNo, payload.pdfBase64);
    default: throw new Error("Unknown action: " + action);
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- One-time setup ----------

function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheetWithHeaders(ss, "Sales", SALES_HEADERS);
  ensureSheetWithHeaders(ss, "_Events", EVENTS_HEADERS);
  ensureSheetWithHeaders(ss, "_Stock", STOCK_HEADERS);
  const products = ensureSheetWithHeaders(ss, "_Products", PRODUCTS_HEADERS);
  if (products.getLastRow() < 2) {
    // Website prices, per Achintha's product price list (Aug 2026).
    // SKU blank = ERP item code still pending (chase Kawmani/Madushan).
    const seed = [
      ["p-bchoco", "P/BP-Sup- BChoco", "Protein Powder", 9800, "40031216"],
      ["p-ccvanilla", "P/BP-Sup- CCVanilla", "Protein Powder", 9800, "40031217"],
      ["p-mango", "P/BP-Sup- Mango", "Protein Powder", 9800, "40031313"],
      ["p-bchoco-sachet", "P/BP-Sup-BChoco-Sachet", "Sachets", 700, "40031235"],
      ["p-ccvanilla-sachet", "P/BP-Sup-CCVanill-Sachet", "Sachets", 700, "40031236"],
      ["p-mango-sachet", "P/BP-Sup-Mango-Sachet", "Sachets", 700, "40031275"],
      ["p-hpo", "H/P Oats", "Oats", 1200, "40031219"],
      ["p-pb-coffee", "Protein Balls - Coffee", "Protein Balls", 490, "40031268"],
      ["p-pb-chocolate", "Protein Balls - Chocolate", "Protein Balls", 490, "40031269"],
      ["p-creatine-unflavored", "Creatine-Unflavored", "Creatine", 5000, "40031261"],
      ["p-creatine-lemon", "Creatine-Lemon", "Creatine", 5000, "40031259"],
      ["p-creatine-watermelon", "Creatine-Watemelon", "Creatine", 5000, "40031260"],
      ["p-shaker", "Shaker", "Accessories", 3000, "50007271"],
      ["p-gymbag", "Gym Bag", "Accessories", 12000, "50007272"],
      ["p-scoopertag", "Scooper tag", "Accessories", 1000, "50007155"],
      ["p-towels", "Towels (1 pair)", "Accessories", 1000, "50007181"],
      ["p-bliss-caramel", "Bliss Balls - Salted Caramel", "Bliss Balls", 300, "40031264"],
      ["p-bliss-choco", "Bliss Balls - Choco Blast", "Bliss Balls", 300, "40031262"],
      ["p-bliss-tutti", "Bliss Balls - Tutti Frutti", "Bliss Balls", 300, "40031263"],
      ["p-hpo-spicyramen", "HPO - Spicy Ramen", "Oats", 1300, ""],
      ["p-hpo-masalatwist", "HPO - Masala Twist", "Oats", 1300, ""],
      ["p-yeast-icedcoffee", "Yeast Protein - Iced Coffee", "Yeast Protein", 9800, ""],
      ["p-yeast-chocolate", "Yeast Protein - Chocolate", "Yeast Protein", 9800, ""],
      ["p-electrolytes-lemon", "Eletrolytes - Lemon", "Electrolytes", 500, "40031329"],
      ["p-electrolytes-mango", "Eletrolytes - Mango", "Electrolytes", 500, "40031328"],
      ["p-electrolytes-orange", "Eletrolytes - Orange", "Electrolytes", 500, "40031326"],
      ["p-electrolytes-berry", "Eletrolytes - Berry", "Electrolytes", 500, "40031327"],
      ["p-bcaa", "BCAA", "BCAA", 5000, "40031324"],
      ["p-preworkout", "Preworkout", "Pre-Workout", 5000, "40031325"],
      ["p-eletronyts", "Eletronyts", "Electrolytes", 600, ""],
      ["p-eletroflyts", "Eletroflyts", "Electrolytes", 600, ""],
      ["p-electrolytes-experience", "Eletrolytes - Experience Pack", "Electrolytes", 500, "40031327"],
    ];
    products.getRange(2, 1, seed.length, seed[0].length).setValues(seed);
  }
}

function ensureSheetWithHeaders(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// ---------- Helpers ----------

function getSheet(name) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet) throw new Error("Sheet not found: " + name + " - run setupSheet() once.");
  return sheet;
}

function sheetToObjects(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0];
  return values.slice(1).map((row) => {
    const obj = {};
    headers.forEach((h, i) => (obj[h] = row[i]));
    return obj;
  }).filter((o) => o[headers[0]] !== "" && o[headers[0]] != null);
}

function findRowIndexByValue(sheet, colIndex1based, value) {
  const values = sheet.getRange(2, colIndex1based, Math.max(sheet.getLastRow() - 1, 0), 1).getValues();
  for (let i = 0; i < values.length; i++) {
    if (values[i][0] === value) return i + 2; // 1-based row, +1 for header
  }
  return -1;
}

function safeJson(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch (e) {
    return fallback;
  }
}

// ---------- Actions ----------

function actionBootstrap() {
  const products = sheetToObjects(getSheet("_Products")).map((p) => ({
    id: String(p["Product ID"]),
    name: String(p["Name"]),
    category: String(p["Category"]),
    price: Number(p["Price"]) || 0,
    sku: p["SKU"] ? String(p["SKU"]) : undefined,
  }));

  const events = sheetToObjects(getSheet("_Events")).map(rowToEvent);

  return { products: products, events: events };
}

function rowToEvent(row) {
  return {
    id: String(row["Event ID"]),
    name: String(row["Name"]),
    date: formatDateCell(row["Date"]),
    status: String(row["Status"] || "draft"),
    discount: {
      type: row["Discount Type"] || "none",
      overallPercent: row["Discount Percent"] !== "" ? Number(row["Discount Percent"]) : undefined,
      productOverrides: safeJson(row["Discount Overrides JSON"], []),
    },
    tileProductIds: safeJson(row["Tile Product IDs JSON"], []),
    createdAt: row["Created At"],
    closedAt: row["Closed At"] || undefined,
  };
}

function formatDateCell(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return String(val);
}

function actionCreateEvent(name, date) {
  const sheet = getSheet("_Events");
  const count = sheet.getLastRow() > 0 ? sheet.getLastRow() - 1 : 0;
  const dd = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "ddMMyy");
  const id = "EVT-" + dd + "-" + String(count + 1).padStart(2, "0");
  sheet.appendRow([
    id, name, date, "draft", "none", "", "[]", "[]",
    new Date().toISOString(), "",
  ]);
  return { event: rowToEvent({ "Event ID": id, "Name": name, "Date": date, "Status": "draft",
    "Discount Type": "none", "Discount Percent": "", "Discount Overrides JSON": "[]",
    "Tile Product IDs JSON": "[]", "Created At": new Date().toISOString(), "Closed At": "" }) };
}

function actionSetStatus(eventId, status) {
  const sheet = getSheet("_Events");
  const row = findRowIndexByValue(sheet, 1, eventId);
  if (row === -1) throw new Error("Event not found: " + eventId);
  const statusCol = EVENTS_HEADERS.indexOf("Status") + 1;
  sheet.getRange(row, statusCol).setValue(status);
  if (status === "closed") {
    const closedCol = EVENTS_HEADERS.indexOf("Closed At") + 1;
    sheet.getRange(row, closedCol).setValue(new Date().toISOString());
  }
  return { status: status };
}

function actionSetEventTiles(eventId, tileProductIds) {
  const sheet = getSheet("_Events");
  const row = findRowIndexByValue(sheet, 1, eventId);
  if (row === -1) throw new Error("Event not found: " + eventId);
  const col = EVENTS_HEADERS.indexOf("Tile Product IDs JSON") + 1;
  sheet.getRange(row, col).setValue(JSON.stringify(tileProductIds));
  return { tileProductIds: tileProductIds };
}

function actionSetDiscount(eventId, discount) {
  const sheet = getSheet("_Events");
  const row = findRowIndexByValue(sheet, 1, eventId);
  if (row === -1) throw new Error("Event not found: " + eventId);
  sheet.getRange(row, EVENTS_HEADERS.indexOf("Discount Type") + 1).setValue(discount.type || "none");
  sheet.getRange(row, EVENTS_HEADERS.indexOf("Discount Percent") + 1)
    .setValue(discount.overallPercent != null ? discount.overallPercent : "");
  sheet.getRange(row, EVENTS_HEADERS.indexOf("Discount Overrides JSON") + 1)
    .setValue(JSON.stringify(discount.productOverrides || []));
  return { discount: discount };
}

function actionAllocateStock(eventId, productId, delta) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = getSheet("_Stock");
    const values = sheet.getDataRange().getValues();
    let rowIdx = -1;
    for (let i = 1; i < values.length; i++) {
      if (values[i][0] === eventId && values[i][1] === productId) { rowIdx = i + 1; break; }
    }
    if (rowIdx === -1) {
      sheet.appendRow([eventId, productId, Math.max(0, delta)]);
    } else {
      const current = Number(sheet.getRange(rowIdx, 3).getValue()) || 0;
      sheet.getRange(rowIdx, 3).setValue(Math.max(0, current + delta));
    }
  } finally {
    lock.releaseLock();
  }
  return actionGetEventStock(eventId);
}

/**
 * Sets absolute allocated quantities for a batch of products in one atomic
 * write (used by the admin Stock tab's Save button). This replaced the old
 * click-to-increment flow, which fired one request per click with no lock -
 * rapid clicks could race and lose an update.
 */
function actionSetEventStock(eventId, allocations) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = getSheet("_Stock");
    const values = sheet.getDataRange().getValues();
    const rowByProduct = {};
    for (let i = 1; i < values.length; i++) {
      if (values[i][0] === eventId) rowByProduct[values[i][1]] = i + 1;
    }
    const newRows = [];
    allocations.forEach(function (a) {
      const qty = Math.max(0, Number(a.allocated) || 0);
      const row = rowByProduct[a.productId];
      if (row) {
        sheet.getRange(row, 3).setValue(qty);
      } else {
        newRows.push([eventId, a.productId, qty]);
      }
    });
    if (newRows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, newRows.length, 3).setValues(newRows);
    }
  } finally {
    lock.releaseLock();
  }
  return actionGetEventStock(eventId);
}

function actionGetEventStock(eventId) {
  const stockRows = sheetToObjects(getSheet("_Stock")).filter((r) => r["Event ID"] === eventId);
  const soldMap = getSoldMapForEvent(eventId);
  const allocations = stockRows.map((r) => ({
    eventId: eventId,
    productId: String(r["Product ID"]),
    allocated: Number(r["Allocated"]) || 0,
    sold: soldMap[String(r["Product ID"])] || 0,
  }));
  return { allocations: allocations };
}

function getSoldMapForEvent(eventId) {
  const sales = sheetToObjects(getSheet("Sales")).filter((r) => r["Event ID"] === eventId);
  const map = {};
  sales.forEach((r) => {
    for (let i = 1; i <= 6; i++) {
      const pid = r["Product " + i];
      const qty = Number(r["Qty " + i]) || 0;
      if (pid) map[pid] = (map[pid] || 0) + qty;
    }
  });
  return map;
}

function actionRecordSales(sales) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = getSheet("Sales");
    const lastRow = sheet.getLastRow();
    // Bug fix: when the sheet has only the header row (lastRow === 1), asking
    // for a range with 0 rows throws in Apps Script - which was silently
    // failing every sync attempt on a fresh sheet. Guard against that.
    const existingRefs = new Set(
      lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat() : []
    );
    const rows = [];
    const syncedRefs = [];

    sales.forEach((sale) => {
      if (existingRefs.has(sale.refNo)) {
        syncedRefs.push(sale.refNo); // already recorded, treat as synced (idempotent)
        return;
      }
      const lines = sale.lines || [];
      const slots = [];
      for (let i = 0; i < 6; i++) {
        if (lines[i]) { slots.push(lines[i].productId, lines[i].qty); }
        else { slots.push("", ""); }
      }
      const overflow = lines.slice(6).map((l) => `${l.productId} x${l.qty}`).join(", ");
      const created = new Date(sale.createdAt);

      rows.push([
        sale.refNo, sale.eventId, sale.eventName,
        Utilities.formatDate(created, Session.getScriptTimeZone(), "yyyy-MM-dd"),
        Utilities.formatDate(created, Session.getScriptTimeZone(), "HH:mm"),
        sale.staffName, sale.customerName || "", sale.phone || "", sale.email || "",
        ...slots,
        sale.subtotal, sale.discountType, sale.discountAmount, sale.total,
        sale.paymentMethod, sale.invoiceDelivery, sale.deviceId,
        new Date().toISOString(), overflow,
      ]);
      syncedRefs.push(sale.refNo);
    });

    if (rows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
    }
    return { syncedRefs: syncedRefs };
  } finally {
    lock.releaseLock();
  }
}

function actionGetReconciliation(eventId) {
  const products = sheetToObjects(getSheet("_Products"));
  const nameById = {};
  products.forEach((p) => (nameById[String(p["Product ID"])] = String(p["Name"])));

  const stock = actionGetEventStock(eventId).allocations;
  const rows = stock.map((a) => ({
    productId: a.productId,
    productName: nameById[a.productId] || a.productId,
    allocated: a.allocated,
    sold: a.sold,
    remaining: a.allocated - a.sold,
  }));

  const sales = sheetToObjects(getSheet("Sales")).filter((r) => r["Event ID"] === eventId);
  const totalRevenue = sales.reduce((sum, r) => sum + (Number(r["Total Sale"]) || 0), 0);

  return { rows: rows, totalRevenue: totalRevenue };
}

/**
 * Batch-updates prices in the _Products catalog (used by the admin Catalog
 * page's category bulk-price and per-product editing). Lock-protected for
 * the same reason as actionSetEventStock - avoids racing writes if two
 * admin sessions save around the same time.
 */
function actionUpdateProducts(products) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = getSheet("_Products");
    const values = sheet.getDataRange().getValues();
    const idColIdx = PRODUCTS_HEADERS.indexOf("Product ID");
    const priceCol = PRODUCTS_HEADERS.indexOf("Price") + 1;
    const rowById = {};
    for (let i = 1; i < values.length; i++) {
      rowById[values[i][idColIdx]] = i + 1;
    }
    products.forEach(function (p) {
      const row = rowById[p.id];
      if (row) sheet.getRange(row, priceCol).setValue(Number(p.price) || 0);
    });
  } finally {
    lock.releaseLock();
  }
  return actionBootstrap();
}

/**
 * Uploads an invoice PDF to a Drive folder and returns a shareable link.
 * Used so a WhatsApp message can include a tap-to-view invoice link instead
 * of requiring the invoice to be manually downloaded and re-attached.
 */
function actionUploadInvoicePDF(refNo, pdfBase64) {
  const folder = getOrCreateFolder("Onyx Event Invoices");
  const bytes = Utilities.base64Decode(pdfBase64);
  const blob = Utilities.newBlob(bytes, "application/pdf", "Onyx-Invoice-" + refNo + ".pdf");
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { url: file.getUrl() };
}

function getOrCreateFolder(name) {
  const existing = DriveApp.getFoldersByName(name);
  if (existing.hasNext()) return existing.next();
  return DriveApp.createFolder(name);
}
