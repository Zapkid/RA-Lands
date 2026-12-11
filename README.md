# RA Lands

Website for RA Land Investments LLC: land listings with financing details, plus independent land advisory.
Built with Next.js (App Router), TypeScript and Tailwind CSS v4, Supabase for listings, and Vercel for hosting.

```bash
npm install
cp .env.example .env.local   # then fill it in (see below)
npm run dev                  # http://localhost:3000
npm run lint && npm run typecheck && npm run build
```

Without Supabase variables, `npm run dev` shows six clearly labelled **sample listings** so the design can be
reviewed. A production build shows no listings until Supabase is connected (set
`NEXT_PUBLIC_USE_SAMPLE_PARCELS=1` to preview samples on a deployment).

## Pages

| Route | What it is |
| --- | --- |
| `/` | Hero, featured properties, why choose us, advisory services, how it works |
| `/properties` | Listing grid with state, acreage, price and status filters and sorting |
| `/properties/[code]` | Parcel page: photos, details, financing terms, map link, inquiry form |
| `/about`, `/how-it-works`, `/faq`, `/contact`, `/privacy` | Information pages |
| `/ra-admin` | Private listings admin (not linked, `noindex`) |

## Listings admin (`/ra-admin`)

The owner adds, edits, publishes or hides, reorders and deletes listings, including photos, and sets each
parcel's status (For Sale, Under Contract, Sold) and optional financing terms.

- Sign-in is **Google only**, for the accounts in `ADMIN_EMAILS` (`src/lib/admin.ts`, currently
  `revital.halevi@gmail.com` and `rowan.kendal@gmail.com`). Any other Google account, or any other sign-in method,
  is refused by both the page and the database.
- Data lives in `public.parcels` and the public `parcel-photos` storage bucket in Supabase.
- Access is enforced in the database (row-level security via `public.is_admin()`), not just in the page, so the
  publishable key is safe in the browser. **Keep the admin email list in `src/lib/admin.ts` and in the SQL
  function in sync.**
- Saving revalidates the public pages immediately.

### One-time Supabase setup (done by the client)

1. Create a Supabase project.
2. In the SQL editor, run both files in `supabase/migrations`, in order: `20261116000000_parcels_and_photos.sql`,
   then `20261206000000_listing_fees.sql` (adds document fee, monthly note fee, property tax and map link).
3. Run `supabase/migrations/20261211000000_google_admin.sql` too (switches the admin gate to the two Google accounts).
4. **Google sign-in** (see "Google sign-in setup" below), then **Authentication > URL Configuration**: set the Site
   URL to the production domain and add `https://<domain>/auth/callback` (and the Vercel preview pattern if wanted)
   as redirect URLs.
5. **Settings > API**: copy the project URL and publishable key into `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in Vercel, then redeploy.

### Google sign-in setup

1. Google Cloud Console (console.cloud.google.com): create or pick a project.
2. **APIs & Services > OAuth consent screen**: user type External, app name "RA Lands Admin", support email, then
   under **Test users** add both admin emails (or publish the app so it is not limited to test users).
3. **Credentials > Create credentials > OAuth client ID**, type **Web application**. Under **Authorized redirect
   URIs** add `https://<your-project-ref>.supabase.co/auth/v1/callback` (copy it from Supabase: Authentication >
   Providers > Google). Copy the Client ID and Client secret.
4. Supabase **Authentication > Providers > Google**: enable it, paste the Client ID and secret, save.
5. Supabase **Authentication > Providers**: turn **Email** off, so Google is the only way in.
6. Open `/ra-admin` and click **Sign in with Google** with one of the two accounts.

### Loading the first listings

`supabase/seeds/golden-valley-209-11-005.sql` publishes APN 209-11-005 (2.06 acres, Golden Valley, AZ) as three
listings, RA-1001 to RA-1003, using the photos in `public/listings/golden-valley-209-11-005`. Run it once in the
SQL editor after the migrations (re-running does nothing). Edit, reorder, unpublish or delete them later in
`/ra-admin`; replace the copies with real, different lots as they come in.

## Forms

The contact form, property inquiries, Sell Your Land form and mailing-list signups all post to `/api/contact`, which
validates the input (honeypot field, length limits, header-injection safe, light per-IP throttle) and emails it to
`info@ralandinvestments.com` (override with `CONTACT_TO_EMAIL`). Nothing is stored and **Supabase is not involved**.
Replies go straight to the visitor (Reply-To).

Two ways to deliver the email:

- **SMTP2GO (recommended, reliable):** set `SMTP2GO_API_KEY` and `CONTACT_FROM_EMAIL` in Vercel and redeploy.
  `CONTACT_FROM_EMAIL` must be on a sender domain verified in SMTP2GO, e.g. `noreply@ralandinvestments.com`.
- **No setup (fallback):** with no SMTP2GO variables the route relays through FormSubmit. The first submission
  makes FormSubmit email `info@ralandinvestments.com` an activation link; click it once and later submissions
  arrive normally. Delivery depends on that third party, so use SMTP2GO for production.

## Good practices in place

- Security headers and a static CSP in `next.config.ts` (the only outside origin is the Supabase project).
- Public pages set no cookies and load no third-party scripts; the proxy only touches `/ra-admin`.
- Static generation with on-demand revalidation, sitemap (includes parcels), robots, canonical URLs, Open Graph,
  JSON-LD (organization, FAQ, product offers).
- Accessibility: skip link, landmarks, labelled form controls, visible focus, reduced-motion support, keyboard
  navigable menu and filters.
- Self-hosted font (Plus Jakarta Sans) through `next/font`.

## Content to review before launch

- Copy on About, How It Works, FAQ and Privacy is a draft written from the RA Land Investments site. The
  business should confirm every statement (financing, signing and deed steps, privacy and terms) and have the
  policy reviewed.
- Parcel and hero imagery are illustrations in the brand palette (`LandscapeArt`), not photos. Upload real
  photos per parcel in the admin; the hero collage can be swapped for photos too.
- Testimonials are intentionally omitted until real ones are available.
- Set `NEXT_PUBLIC_SITE_URL` to the real domain.

## Deployment

Deployed on Vercel (Git integration). Set the environment variables from `.env.example` in the Vercel project.
