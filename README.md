# RA Lands

Website for RA Land Investments LLC: land listings with financing details, plus independent land advisory.
Built with Next.js (App Router), TypeScript and Tailwind CSS v4, Vercel Blob for listings, and Vercel for hosting.

```bash
npm install
cp .env.example .env.local   # then fill it in (see below)
npm run dev                  # http://localhost:3000
npm run lint && npm run typecheck && npm run build
```

Until listings are saved in `/ra-admin` the site shows the three Golden Valley listings. Set
`NEXT_PUBLIC_USE_SAMPLE_PARCELS=1` to preview six clearly labelled sample listings instead.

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

- Sign-in is **email + one-time code**. Only the addresses in `ADMIN_EMAILS` (`src/lib/admin.ts`, currently
  `revital.halevi@gmail.com` and `rowan.kendal@gmail.com`) are sent a code; anyone else sees the same screen but
  gets nothing and cannot sign in. Codes are 8 digits and valid for 10 minutes; a session lasts 7 days.
- No database or auth service: login is stateless (signed cookies, `src/lib/auth.ts`), listings are one JSON file
  and the photos in **Vercel Blob** (`src/lib/store.ts`). Until the first save the three Golden Valley listings
  (RA-1001 to RA-1003, APN 209-11-005) are shown.
- Saving revalidates the public pages immediately.

### One-time setup (Vercel only, plus SMTP2GO for email)

1. **Blob store**: Vercel project > **Storage** > **Create** > **Blob** (public access), connect it to the
   project. Vercel adds `BLOB_READ_WRITE_TOKEN` automatically.
2. **Session secret**: add `ADMIN_SESSION_SECRET` = a random string of 32+ characters (for example
   `openssl rand -base64 32`). Changing it signs everyone out.
3. **Email for the codes**: the same SMTP2GO variables the forms use (`SMTP2GO_API_KEY`, `CONTACT_FROM_EMAIL`,
   see "Forms"). The code email is sent from `CONTACT_FROM_EMAIL`.
4. Redeploy, open `/ra-admin`, enter one of the two emails, type the code from the inbox.
5. Recommended: in Vercel **Firewall > Rules** add a rate limit on `/ra-admin` (for example 10 requests a minute
   per IP). The built-in throttle is per server instance only, and the code is stateless, so the firewall is the
   real brake on guessing.

Local development needs none of this: without the variables, codes are printed in the terminal running
`npm run dev`, and data goes to `.data/` and `public/dev-uploads/` (both git-ignored).

Edit, reorder, unpublish or delete the Golden Valley listings in `/ra-admin`; replace the copies with real,
different lots as they come in.

## Forms

The contact form, property inquiries, Sell Your Land form and mailing-list signups all post to `/api/contact`, which
validates the input (honeypot field, length limits, header-injection safe, light per-IP throttle) and emails it to
`info@ralandinvestments.com` (override with `CONTACT_TO_EMAIL`). Nothing is stored.
Replies go straight to the visitor (Reply-To).

Two ways to deliver the email:

- **SMTP2GO (recommended, reliable):** set `SMTP2GO_API_KEY` and `CONTACT_FROM_EMAIL` in Vercel and redeploy.
  `CONTACT_FROM_EMAIL` must be on a sender domain verified in SMTP2GO, e.g. `noreply@ralandinvestments.com`.
- **No setup (fallback):** with no SMTP2GO variables the route relays through FormSubmit. The first submission
  makes FormSubmit email `info@ralandinvestments.com` an activation link; click it once and later submissions
  arrive normally. Delivery depends on that third party, so use SMTP2GO for production.

## Good practices in place

- Security headers and a static CSP in `next.config.ts` (the only outside image origin is Vercel Blob).
- Public pages set no cookies and load no third-party scripts; only `/ra-admin` sets cookies.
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
