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

## Price ticker (Government Ready Reckoner rates)

The government publishes these rates once a year on the IGR Maharashtra e-ASR page, zone by zone, without a downloadable file,
and the site is not reachable from servers outside India. So rates are loaded in bulk from a sheet instead of one by one:

1. **Admin → Market rates → Import from a sheet → Download Pune template** (42 localities, names only).
2. Fill the flat and land rate per square metre for the localities you want (leave the rest blank) and, optionally, the zone number.
3. Copy the rows from Excel / Google Sheets, paste them into the box, check the preview and click **Import**.
   Per-square-metre figures are converted to per square foot automatically. Existing localities are updated, new ones added.
4. Repeat once a year after the April revision. **Show all / Hide all** switches the whole ticker on or off.

A locality has several zones with different rates; use the zone that best represents it. Never load figures from property portals as government rates.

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
