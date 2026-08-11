# Onyx Events POS

Offline-first point-of-sale for Onyx Nutrition events (expos, gyms, pop-ups).
Runs as an installable PWA so it works on phones with no data/wifi and syncs
sales to a Google Sheet once connectivity returns.

All Rights Reserved — Built By Achintha Jayasekara

---

## What's in here

- `app/` — Next.js 14 App Router pages (login, event picker, POS, admin)
- `components/` — shared UI pieces
- `lib/` — offline queue (IndexedDB), pricing/discount logic, PDF invoices,
  auth, and the API layer that talks to your Google Sheet
- `gas/EventsBackend.gs` — the Apps Script backend you deploy to a new
  Google Sheet. This is the "database" — no separate server needed.
- `public/sw.js` + `public/manifest.webmanifest` — PWA/offline app-shell setup

---

## 1. Set up the Google Sheet backend

1. Create a **new** Google Sheet (separate from your main Onyx Data Sheet, as
   agreed) — e.g. "Onyx Events Sales".
2. Extensions → Apps Script. Delete the default `Code.gs` content and paste
   in the contents of `gas/EventsBackend.gs`.
3. At the top of the script, change `SHARED_SECRET` to a long random string
   (this stops randoms from hitting your sync URL — it's not visible to
   users, only used server-to-server).
4. In the Apps Script editor, select the `setupSheet` function from the
   function dropdown and click **Run** once. This creates the `Sales`,
   `_Events`, `_Stock`, and `_Products` tabs with headers, and seeds
   `_Products` with a handful of starter rows.
5. Open the `_Products` tab and replace the seed rows with your real catalog
   (Product ID, Name, Category, Price, SKU). Product ID can be anything
   unique — reusing your existing ERP codes (e.g. `40031219` for H/P Oats)
   keeps this consistent with your other sheets.
6. Deploy → New deployment → type **Web app** → Execute as **Me** → Who has
   access **Anyone**. Deploy, then copy the `/exec` URL it gives you.
7. **Important:** every time you edit the script later, use **Manage
   deployments → Edit → New version** on the *same* deployment rather than
   creating a brand-new one — otherwise the URL changes and you'd need to
   update Vercel too (same gotcha as your other Apps Script projects).

**If you already ran `setupSheet()` once before this update:** the script
only creates headers on a completely empty tab, so it won't retroactively
add the new **Email** column to your existing `Sales` tab. Insert it
manually — right-click the "Product 1" column header → Insert column left,
then type `Email` in that new header cell (it should sit between "Phone"
and "Product 1", matching the header list in `EventsBackend.gs`).

---

## 2. Configure environment variables

Copy `.env.example` to `.env` locally for dev, and set the same values in
Vercel (Project → Settings → Environment Variables) for production:

| Variable | Value |
|---|---|
| `GAS_EVENTS_URL` | The `/exec` URL from step 1.6 |
| `GAS_EVENTS_SECRET` | The same string you put in `SHARED_SECRET` |
| `STAFF_PASSWORD` | Password event staff type in to use the POS |
| `ADMIN_PASSWORD` | Your password — also works on the staff login screen |
| `SESSION_SECRET` | Any long random string (signs the login cookie) |

If `GAS_EVENTS_URL` is left blank, the app still runs in **demo mode** with a
placeholder catalog and no data persistence — useful for trying the UI
before the sheet is wired up, but don't use it for a real event.

---

## 3. Run locally

```
npm install
npm run dev
```

Open http://localhost:3000 — you'll land on the login screen.

---

## 4. Deploy to Vercel

```
git init
git add .
git commit -m "Onyx Events POS - initial build"
gh repo create gmachintha-cpu/onyx-events-pos --private --source=. --push
```

(Or push manually to a repo you create on github.com under `gmachintha-cpu`,
then import it in Vercel same as your other apps — set the environment
variables from step 2 there.)

Once deployed, open the Vercel URL on a phone and use the browser's
"Add to Home Screen" — it installs like a native app icon.

---

## 5. Day-of-event workflow

**Before the event (admin):**
1. Log in with the admin password at `/admin`.
2. **Events → New Event** — name and date.
3. Open the event → **Stock** tab → allocate quantities per product you're
   bringing (this pulls from your `_Products` catalog, not your live Shopify
   stock — a separate pool, as agreed).
4. **Tiles** tab → pick which allocated products should show as tiles on
   the staff home screen.
5. **Discounts** tab → set an event-wide % off, or override specific
   product prices, if you're running a promo.
6. Click **Activate event for staff** at the top.

**During the event (staff):**
1. Open the app, log in with the staff password + their name.
2. Pick the event from the list (if more than one is running that day).
3. Tap tiles to add to cart, adjust quantities in the cart, checkout with
   payment method (Cash/Card/Bank Transfer/QR) and choose how to deliver the
   invoice (PDF download, WhatsApp/Email share sheet, or skip).
4. Works with no signal — sales queue on the phone and sync automatically
   once back online. The badge at the top shows Synced / Syncing / Offline.

**Mid-event (admin):** you can add or remove stock at any time from the same
Stock tab — tiles and remaining counts update live.

**After the event (admin):** open the event → **View reconciliation
report** for allocated vs sold vs remaining per product, plus total revenue.

---

## Notes & known limitations (phase 1)

- **No receipt printer support yet** — invoices are PDF (download), a
  WhatsApp message with a tap-to-view link, or a direct email. Printer
  support is a planned phase-2 add-on, same as camera barcode scanning.
- Multiple phones can sell offline under the same event simultaneously —
  each device gets a short ID baked into its sale reference numbers so they
  never collide when syncing back.
- The product catalog itself is edited in the `_Products` tab of the Google
  Sheet, or from **Admin → Catalog** in the app (both write to the same
  sheet, so either works).
- **Long-press a tile** on the POS screen to remove one unit from the cart
  without opening the cart drawer. A short tap still adds one.

### Sending invoices by WhatsApp

Tapping WhatsApp at checkout uploads the invoice PDF to a Drive folder
("Onyx Event Invoices" — created automatically the first time) and opens a
pre-filled WhatsApp chat to the customer's number with a tap-to-view link,
instead of requiring the PDF to be manually re-attached. This works for any
number without saving it as a contact first, and doesn't need any separate
login — it opens whichever WhatsApp is already on the staff member's phone.

**A fully automated send** (from a dedicated business number, with no app
switch at all) is possible but is a bigger, separate project: it needs a
Meta WhatsApp Business Platform account, a verified business phone number,
and Meta's approval of a message template (their policy requires an
approved template for messaging someone who hasn't messaged you first —
which is the case for every new customer at an event). That approval
process is typically 1–3 days and happens on Meta's side, not something I
can set up on your behalf. If you want to pursue it: create a Meta Business
account at business.facebook.com, add WhatsApp as a product, verify a phone
number, and get a permanent access token — send me those credentials once
you have them and I'll build the direct-send integration.

### Sending invoices by email

This needs a one-time setup:

1. Sign up at [resend.com](https://resend.com) (free tier: 3,000 emails/month)
2. Verify your sending domain (e.g. `onyxnutri.com`) by adding the DNS
   records Resend gives you — or start immediately using their shared
   `onboarding@resend.dev` sender while DNS verification is pending
3. Copy your API key into `RESEND_API_KEY`, and set `INVOICE_FROM_EMAIL` to
   something like `invoices@onyxnutri.com` (once verified) or
   `onboarding@resend.dev` (for testing)

Until these are set, tapping Email at checkout downloads the PDF and opens
a draft email instead — nothing breaks, it just needs a person to attach
and send manually until the above is configured.

