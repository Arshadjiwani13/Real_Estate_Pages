# Jiwani Properties

Marketing website for the Jiwani family's property portfolio, with a private owner-only admin panel.

- **Public site:** home, searchable listings (type, buy/rent, city, budget, BHK), property pages with gallery, key facts, amenities, map, enquiry form, WhatsApp and call buttons. English / हिंदी toggle. Floating WhatsApp button, and a home-page ticker of Government Ready Reckoner rates by locality (entered in Admin → Market rates).
- **Admin (`/admin`):** single login. Add, edit, duplicate or delete properties; upload photos, floor plans, brochures; switch each listing **Visible / Hidden** and **Featured**; mark Sold / Rented; manage enquiries; edit contact details.
- **Minimal mandatory fields:** a draft needs only *title, category, sale/rent*. To publish: city, locality, one area value, a price (or "Price on request") and one photo. Everything else is optional and hidden on the site when empty.
- **Privacy:** exact address and map pin are shown only when ticked per property. Survey/Gat numbers and private notes are stored in an admin-only table and never sent to visitors.

**Stack:** Next.js 16 (App Router) · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, Row Level Security) · Resend (email) · Vercel hosting. Runs at ₹0/month on free tiers.

## Run locally

```bash
npm install
npm run dev
```

Without Supabase credentials the site runs in **demo mode** with sample listings and a read-only admin preview. To go live follow **[SETUP.md](./SETUP.md)**.

## Project layout

| Path | Purpose |
|---|---|
| `app/(public)/` | Public pages: home, properties, property detail, about, contact |
| `app/admin/` | Login, dashboard, property editor, enquiries, settings; `actions.ts` holds all server actions |
| `app/api/enquiry` | Enquiry endpoint (validation, spam checks, DB insert, email) |
| `components/` | `site/` (header, footer), `property/` (cards, gallery, enquiry form), `admin/` |
| `lib/` | Data access, types, formatting (₹ Lakh/Cr), options, validation, i18n dictionaries |
| `supabase/migrations/` | `0001_init.sql`: schema, security policies, storage bucket. `0002_market_rates.sql`: ticker rates table |
| `proxy.ts` | Refreshes the admin session and protects `/admin` |
