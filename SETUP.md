# Go-live guide (about 30 minutes)

## 1. Supabase (database, login, photo storage) — free

1. Create an account at https://supabase.com → **New project**. Region: **Mumbai (ap-south-1)**. Save the database password somewhere safe.
2. **SQL Editor → New query** → paste all of `supabase/migrations/0001_init.sql` → **Run**.
3. **Authentication → Sign In / Providers → Email**: keep Email enabled, and **turn OFF "Allow new users to sign up"** so nobody else can create an account.
4. **Authentication → Users → Add user → Create new user**: your email + a strong password, tick *Auto confirm user*.
5. Back in **SQL Editor**, allow that email to manage the site:
   ```sql
   insert into admin_users (email) values ('your-email@example.com');
   ```
6. **Project Settings → API keys**: copy the *Project URL* and the *Publishable* key (or legacy *anon public* key). Never use the `service_role` / secret key in this app.

## 2. Contact details

Open the site's `/admin/settings` after deploying and enter phone, WhatsApp number, email and address.

## 3. Enquiry emails (optional) — free

1. Create an account at https://resend.com → **API Keys → Create**.
2. Until you verify a domain, Resend can only deliver to the email you signed up with — use that for `ENQUIRY_NOTIFY_EMAIL`.
3. After buying a domain, verify it in Resend and set `RESEND_FROM`.

Enquiries are always saved in **Admin → Enquiries** even if email is not set up.

## 4. Deploy on Vercel — free (Hobby)

1. Sign in at https://vercel.com with GitHub → **Add New → Project** → import this repository.
2. Add the environment variables from `.env.example` (Supabase URL + key, `NEXT_PUBLIC_SITE_URL`, optional Resend values, `CRON_SECRET`).
3. **Deploy.** Then set `NEXT_PUBLIC_SITE_URL` to the final URL and redeploy.
4. `vercel.json` schedules a daily ping so the free Supabase project is not paused for inactivity.

## 5. Custom domain (optional, ~₹800–1,200 / year)

Buy e.g. `jiwaniproperties.in` from any registrar → Vercel **Project → Settings → Domains → Add** → follow the DNS instructions. Update `NEXT_PUBLIC_SITE_URL`.

## One-time database update (rates, link-only listings, broker flag)

In Supabase **SQL Editor**, paste all of `supabase/migrations/0003_rates_linkonly_broker.sql` and click **Run**.
It is safe to run more than once and already includes `0002`, so a fresh setup needs only `0001` and `0003`.

## Rates panel (Government Ready Reckoner rates)

**Admin → Market rates → Fetch Pune rates** reads the current Annual Statement of Rates straight from the
IGR Maharashtra e-ASR page for about 50 Pune and Pimpri-Chinchwad localities and fills the home-page rates panel. No typing is needed.

- Each locality has many official sub-zones. The panel shows the **median** of the zones that carry a residential flat rate
  (per sq m, converted to per sq ft) and keeps the lowest and highest zone alongside.
- Run it again after the yearly revision (normally 1 April). Existing rows are updated, not duplicated.
- The official site only answers servers in India, which is why `vercel.json` runs the site's functions in Mumbai (`bom1`). Keep that setting.
- Places not on the list (for example Yavatmal, or Hinjewadi, which uses a different rural table) can be added by hand with
  **Add one locality** or in bulk with **Import from a sheet**.
- **Fetch Yavatmal rates** loads the places listed under Yavatmal taluka on the same official page. Tick the ones wanted, correct the
  display name, and fetch; they are saved under city Yavatmal. Places rated per hectare (most villages) are skipped.
- **Show all / Hide all** switches the whole panel on or off. Never load figures from property portals as government rates.

## Sharing and discretion

- **Who can see this property** (edit page, or the Properties list): **Hidden** (only you), **Private link** (not on the website, sitemap or Google; opens only for people you send the link to) or **Public**. Use **Copy link** to send a private link.
- **Sold / rented listings** leave the website automatically after the number of days set in **Site settings** (default 30; 0 keeps them).
- Each property page has **Share on WhatsApp** and a printable **One-page sheet** (contact details can be hidden before printing).
- Enquiries from people who tick **I am a broker / agent** carry a label in **Admin → Enquiries**.
- Photos are re-drawn in the browser before upload, which removes GPS position and other camera data.

## Daily use

1. `/admin/login` → **Add property** → fill title, category, sale/rent → **Save draft & add photos**.
2. Upload photos (first one becomes the cover; reorder or change cover anytime).
3. Under **Who can see this property**, choose **Private link** or **Public**. If something required is missing, the panel lists exactly what.
4. Star a listing to **feature** it on the home page. Use **Order** in the list to control sequence (lower first).
5. When a deal closes, set status to **Sold / Rented** (shown with a ribbon) or simply switch the listing to hidden.

## Security notes

- Row Level Security: visitors can read only published listings and can only *create* enquiries; everything else requires the admin login.
- Spam protection: hidden honeypot field, minimum fill time, and max 5 enquiries per phone number per hour.
- Photos are stored in a public bucket (needed to show them); private documents should not be uploaded as brochure/floor plan.

## Post kit, channel tracking and lead monitor

- **Admin → Post kit**: ready-made text for WhatsApp, broker groups, Facebook, Instagram, LinkedIn, property portals and a
  notice board, built from the listing's own details. Each channel has its own link (`?src=facebook`, `?src=99acres`…).
  Posting is done by hand from your own accounts: portals and Facebook groups do not allow automatic posting.
- **Enquiries** shows which channel each enquiry came from, with a count per channel at the top and in the CSV.
- **Admin → Leads**: searches the public web for posts asking for a property like yours and lists the links. Results are
  shown, not stored, except posts you keep (link and title); nothing is posted and no names or numbers are collected. Reply and private-message text
  with tracked links is on the same screen.

One-time setup:

1. Supabase → SQL Editor: run `supabase/migrations/0004_leads.sql`.
2. Create a web search key at https://api-dashboard.search.brave.com and add it in Vercel → Settings → Environment
   Variables as `BRAVE_SEARCH_API_KEY`. This enables **Search now** on the Leads screen.
3. Redeploy after adding the variable. Search results are shown live and not stored; only posts you press **Keep** on
   are saved (link and title).

## Land records (7/12) and exact plot location

- Run `supabase/migrations/0005_land_records.sql` once. It creates a **private** storage bucket for land records.
- On a property's edit page, **Land records** takes PDFs or photos of the 7/12, 8A or maps. Each can be marked
  "Shown" or "Admin only". Shown records appear only on the property's **private link**, never on a public listing;
  each file opens through a link valid for two minutes.
- **Exact location**: paste a Google Maps or Google Earth link (or coordinates), or press "I am at the plot" while
  standing on it. Private-link pages always show the exact pin on a satellite map with Google Maps, Directions and
  Google Earth buttons; public pages show it only when "Show exact address and map pin publicly" is ticked.

## Commercial search (Admin → Commercial search)

- Pick a Pune locality (the same list as the Ready Reckoner fetch) and press **Run search**: 16 web searches (general, plus 99acres and MagicBricks) look for
  offices and shops for sale and rent. Price and area are read from the search results; list pages, co-working seats
  and unclear results are left out. Nothing from the search is stored.
- Four charts (offices / shops × sale / rent) of ₹ per sq ft: median, average, lowest, highest, outliers in red (left
  out of the figures), and the Ready Reckoner office / shop rate as a dashed line.
- Sample size rules: 30+ listings Reliable; 10–29 Indicative; 5–9 Low sample (no average); under 5 listings only.
- **Add a listing by hand** for listings from WhatsApp, brokers or Facebook; these are saved and included.
- One-time: run `supabase/migrations/0006_commercial.sql`, then **Fetch Pune rates** again to load office / shop rates.
