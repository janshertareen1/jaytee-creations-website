# JayTee Creations — Full Site (from FINAL V15 homepage)

Next.js 15 static export. Homepage = locked V15 design (only links wired to real pages).
Day/night toggle on every page. First load ~117 kB home / ~109 kB inner pages.

## Pages
- `/` — Home (V15: hero, Edit Bay, Services+packages, Selected Work, Hook Analyzer, The Stack, Order builder, pipeline strip, testimonials, FAQ)
- `/services/short-form-video-editing`
- `/services/faceless-cash-cow-videos`
- `/services/documentary-video-editing`
- `/services/vox-map-animation-explainer`
- `/services/ads-and-vsl`
- `/services/ai-faceless-documentary`
- `/services/ai-saas-product-demo`
  (each: SEO title/description, what's included, sample work, Basic/Standard/Premium packages, process strip, service FAQ, CTA to `/?service=<id>#order` with service preselected, related services)
- `/work` — all 28 projects from jaytee.framer.website, category filter, click = YouTube embed modal
- `/about` — Jansher, 9+ years, 500+ projects, 24–48h, tools (main + AI)
- `/contact` — form (name, email, service, budget, deadline, footage link, message); demo submit shows summary + mailto send
- `/blog` + `/blog/<slug>` — blog index + posts (markdown in `content/blog/`, 3 seed SEO posts)
- `/admin` — Decap CMS admin panel (see below; live site only)
- `/faq` — expanded FAQ
- `/terms` — 50% advance, 2 revision rounds, delivery, source files
- `/privacy` — simple privacy page
- `/sitemap.xml`, `/robots.txt` — generated from `siteConfig.domain`

## Where data lives
Editable content is in **`content/`** — the admin panel edits these files,
and the site reads them at build (`src/data/site-data.ts` wires them in):
- `content/settings.json` — brand, email (businessjaytee.co@gmail.com), domain, WhatsApp (+923111786067), socials, stats
- `content/projects.json` — 28 work projects (title, category, client, youtubeId, thumbnail upload, featured, description)
- `content/pricing.json` — services, Basic/Standard/Premium prices + package details, extras (thumbnail $5, rush +25%, source $15), bulk discounts (5+ = 10% off, 10+ = 15% off)
- `content/testimonials.json`, `content/faqs.json` (homepage + full FAQ lists)
- `content/blog/*.md` — blog posts (frontmatter + markdown body)
Service-page SEO copy stays in `src/data/site-data.ts` (`servicePages`).

## Admin panel (/admin, Decap CMS)
Jansher edits everything himself with forms — no code:
- **Projects:** add/edit title, client, YouTube ID (thumbnail auto from YouTube,
  or upload a custom thumbnail image), category (type a new name to create a
  category), description for the video popup, "show on homepage" toggle.
- **Blog posts:** title, date, cover image upload, rich-text body, tags,
  SEO title/description, draft toggle (draft = hidden from site).
- **Prices & packages, testimonials, FAQ, site settings** (email, WhatsApp,
  socials, stats).
Publish flow: login at `/admin` → edit → Publish → Decap commits to GitHub →
hosting rebuilds → change is live in ~1–2 minutes. Uploaded images go to
`public/uploads/` in the repo.
**The admin does NOT work in the single-file preview** — it needs the live
site + GitHub login. Before it can publish, at deploy:
1. ~~Set `backend.repo`~~ — done: `janshertareen1/jaytee-creations-website`
   in `public/admin/config.yml`.
2. Connect login/OAuth: easiest is Netlify hosting + Identity + Git Gateway;
   on Cloudflare Pages / Vercel use a GitHub OAuth app with a small auth
   proxy (e.g. decap-bridge / netlify-cms-github-oauth-provider). Jansher
   logs in with his own GitHub — never share the password.
3. Local test mode: `npx decap-server` in one terminal, `npm run dev` in
   another, open http://localhost:3000/admin/ (`local_backend: true` is set;
   edits write straight to local `content/` files).

## How to change things (without admin)
- **Change a price:** edit `content/pricing.json` → rebuild. Homepage, service page and order builder all update.
- **Add a project:** add one entry to `content/projects.json` (youtubeId = the ID from the YouTube URL). Thumbnail is automatic unless `thumbnail` is set. Set `featured: true` + add title to `HOME_ORDER` in site-data.ts for homepage.
- **Add a blog post:** new `content/blog/<slug>.md` with frontmatter (copy a seed post).

## Run / build
```
npm install
npm run dev     # local preview
npm run build   # static export into out/
```
Deploy = connect the GitHub repo `janshertareen1/jaytee-creations-website`
to Netlify (`netlify.toml` is included: build `npm run build`, publish
`out/`), or upload `out/` to Vercel/Cloudflare Pages.

## Preview files (standalone, for Jansher)
Regenerate all previews with **`node scripts/make-previews.mjs`** (builds, inlines,
then rebuilds so `out/` stays the real site only). Do not hand-inline: the first
hand-made previews missed the percent-encoded `services/[slug]` chunk, which made
`preview-final-service.html` crash with "Application error: a client-side exception".

- **`preview-final-all-v5.html`** — THE one to send Jansher: all pages
  (home, 7 services, work, about, blog + 3 posts, contact, faq, terms, privacy) in one file with
  hash navigation, so every button/link works inside it, order preselect and
  day/night included. Built from `tools/preview-all/` (preview-only route, copied
  into `app/` during the preview build and removed after — never deployed).
- `preview-final-home/service/work/about/contact.html` — single-page previews;
  inter-page links in these point to real routes and won't navigate standalone.
- YouTube thumbnails load from the internet in all previews.

## TODO before live
1. ~~WhatsApp number~~ — done: +923111786067 set in `content/settings.json`; WhatsApp links appear in footer/contact.
2. **Domain** — buy .com, set `domain` in `content/settings.json` (one value; canonical/OG/sitemap/robots follow), attach in hosting.
3. **Form backend** — contact form is demo (summary + mailto). Wire a real email/form service at deploy (marked TODO in `app/components/widgets.tsx`).
4. **6 project videos** — YouTube IDs not found in Framer page text for: Skincare Serum Commercial, Vintage Toy Culture, Kids Quiz Video, 2D Animation, 2D Explainer Video, YouTube Faceless Videos. Cards show "video on request" until IDs are added in `content/projects.json` / admin.
5. **GitHub** — repo created: https://github.com/janshertareen1/jaytee-creations-website (account on a non-business email; businessjaytee.co@gmail.com is business-only). Upload the source zip contents to it (he logs in himself, never share password).
6. **Hosting** — deploy `out/` (or repo) to Vercel/Cloudflare free tier; free subdomain first is fine, .com attaches later without rebuild.
7. **Google Search Console** — verify ownership, submit sitemap.xml, request indexing (Muse does this; Jansher only logs into his Google account).
8. Confirm Facebook page URL in `content/settings.json` socials (currently generic facebook.com placeholder).
9. **Admin panel** — repo set in `public/admin/config.yml`; connect OAuth/login at deploy (see "Admin panel" above).

## Order system (real, Dec 15 2026)

Homepage order panel collects client details (name*, email*, WhatsApp,
country, footage/brief link, deadline, note) and POSTs to the Netlify
Function `netlify/functions/order.mjs`, which:
- recomputes the price server-side from `content/pricing.json`
  (client-sent totals are ignored),
- generates a branded PDF invoice (invoice no. `JT-YYYYMMDD-XXXX`,
  PAYMENT PENDING, 50% advance, payment details, next steps),
- emails the PDF to the client AND a copy with client details to
  businessjaytee.co@gmail.com via Brevo,
- returns the PDF to the browser for instant download (works even
  before email is configured; a warning is shown instead).
Honeypot field drops bots. Payment confirmation stays manual:
client sends receipt by email/WhatsApp, Jansher confirms himself.

### One-time setup (Jansher, ~10 min)
1. Free account at brevo.com (use businessjaytee.co@gmail.com).
2. Brevo: verify sender — Senders & IP > Add sender
   businessjaytee.co@gmail.com, click the verification email.
   (Later, with own domain: authenticate the domain in Brevo for
   better deliverability.)
3. Brevo: SMTP & API > API Keys > create key. Copy it — never paste
   it in chat.
4. Netlify: Site configuration > Environment variables > add:
   - `BREVO_API_KEY` = the Brevo key
   - `ORDER_FROM_EMAIL` = businessjaytee.co@gmail.com
   - `PAYMENT_DETAILS` = account details printed on invoices,
     one per line, e.g. "JazzCash: 03xx-xxxxxxx (Name)" /
     "Bank: ... IBAN ..." / "Payoneer: ...". Until set, invoices show
     clearly-labeled DUMMY account details (03XX-XXXXXXX) so the
     layout can be tested — set the real details in this env var
     before taking real orders; no code change needed.
5. Redeploy (Deploys > Trigger deploy) so env vars take effect,
   then place a test order with your own email.
