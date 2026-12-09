# SEO audit: tattvagurukul.github.io (Phase 0, before any SEO changes)

Audited 2026-12-09 at commit `f9a0cfe`. Static checks ran on the repository files (identical to the live
site). Lighthouse 12.8.2 ran against the live URLs (headless Edge, default throttling). Raw reports are in
`audit/lighthouse/before/*.json`. To rerun the static checks: `node tools/seo-audit.mjs`.

## Summary

The site is technically healthy and fast. Every page scores **98–100** for mobile Performance, and every
indexable page scores 100 for Accessibility, Best Practices and SEO. Two exceptions: fees.html desktop scores
95 for Accessibility (one contrast issue), and 404.html scores 66 for SEO only because it is `noindex` on
purpose. Content is already in the static HTML. The real gaps are **content and targeting**, not technology:

1. **Very little indexable content and no keyword targeting.** There are 6 indexable pages with 240–657
   words each. No page targets a search query a parent would type (for example "online math tutor"). There
   are no landing pages and no guides.
2. **Titles and descriptions aren't tuned:** some are too long, some too short, and none lead with a search
   phrase (see table a).
3. **Structured data is minimal:** a single EducationalOrganization on the home page. There is no WebSite,
   sameAs (Instagram), contactPoint or BreadcrumbList, and nothing on inner pages.
4. **The spelling doesn't match the main audience:** "Maths" is used site-wide, including the share image,
   while the main audience is US parents.
5. **Small technical gaps:** no web manifest, no 16px favicon, a hand-written sitemap `lastmod`, no Twitter
   title/description (it falls back to Open Graph, which is fine), and a 218 KB share image.
6. **Content claims that conflict with the brief:** "exam prep" appears on home and courses, "a progress
   note every month" conflicts with weekly WhatsApp updates, and there are hidden founder-photo slots
   (see i).

## a) Page inventory

| URL | `<title>` (chars) | Meta description (chars) | H1 | Words* | Canonical | Indexable |
|---|---|---|---|---|---|---|
| `/` | Tattva Gurukul \| Online Maths, Coding & AI Classes for Kids (Grades 1–10) (**73**, too long; brand first) | 217, **too long** | Where curious kids learn Maths, Coding and AI | 657 | `/` ✓ | yes |
| `/courses.html` | Courses: Maths, Coding & AI for Grades 1–10 \| Tattva Gurukul (60) | 201, **too long** | Maths, Coding and AI, built around your child | 577 | self ✓ | yes |
| `/fees.html` | Fees & FAQ \| Tattva Gurukul (**27**, too short) | 164 | Fees, and a free first class | 420 | self ✓ | yes |
| `/about.html` | About \| Tattva Gurukul (**22**, too short) | 146 | A gurukul, reimagined | 412 | self ✓ | yes |
| `/book.html` | Book a free demo class \| Tattva Gurukul (39) | 137 | Book a free demo class | 125 | self ✓ | yes |
| `/privacy.html` | Privacy \| Tattva Gurukul (24) | 57, **too short** | Privacy | 240 | self ✓ | yes (see Phase 1.8) |
| `/story.html` | Moved to About \| Tattva Gurukul | none | none | 9 | → `/about.html` | no (`noindex`, meta refresh to about) |
| `/404.html` | Page not found \| Tattva Gurukul | 29 | This page wandered off | 86 | none (correct) | no (`noindex`) |

\*Visible words in the static HTML, without the header and footer counted separately; hidden elements excluded.

- No duplicate titles or descriptions.
- All pages: `<html lang="en">`, `<meta charset="utf-8">` and a viewport meta tag are present.
- `story.html` is an old URL kept as a redirect stub: `noindex`, a canonical to about.html and an instant
  meta refresh. That's acceptable on GitHub Pages, which can't do server redirects.

## b) JavaScript-rendering check

I compared the raw HTML with the DOM after JavaScript ran (headless Edge) for every page.

| Page | Static words | After JS | Only after JS |
|---|---|---|---|
| index, about, courses, privacy, 404 | 657 / 412 / 577 / 240 / 86 | identical | nothing |
| book | 125 | 140 | the subject and format pickers ("Not sure", "Small group"): interactive controls, not content |
| fees | 420 | 408 | the format/currency switches; the format caption text is swapped by JS (same meaning) |

- Headings, subject text, curriculum notes, FAQs, links, WhatsApp links and the footer are all in the
  static HTML. `tools/apply-config.mjs` already pre-renders the settings from `js/content.js`, such as the
  curriculum notes.
- Content that stays hidden until a setting is filled in: reviews, student projects, platform, minimum age,
  policies, Instagram/YouTube/email links, the booking form (needs a Formspree endpoint) and the founder
  photo. These are hidden in the static HTML *and* after JS, so there's no mismatch.
- **Site works with JS off:** yes. Navigation, FAQs (native `<details>`) and every CTA are plain links.

## c) Lighthouse (live site)

Scores are Performance / Accessibility / Best Practices / SEO. INP can't be measured in a lab test, so
Lighthouse reports TBT (Total Blocking Time) in its place. There is no field data (CrUX) yet because the
site is new.

| Page | Mobile P/A/BP/SEO | LCP | CLS | TBT | Desktop P/A/BP/SEO | LCP | CLS |
|---|---|---|---|---|---|---|---|
| `/` | 99 / 100 / 100 / 100 | 2.2 s | 0 | 0 ms | 95 / 100 / 100 / 100 | 1.2 s | 0.001 |
| courses | 100 / 100 / 100 / 100 | 1.8 s | 0 | 0 ms | 100 / 100 / 100 / 100 | 0.6 s | 0 |
| fees | 100 / 100 / 100 / 100 | 1.9 s | 0 | 0 ms | 100 / **95** / 100 / 100 | 0.4 s | 0.033 |
| about | 98 / 100 / 100 / 100 | 2.0 s | 0 | 0 ms | 100 / 100 / 100 / 100 | 0.5 s | 0.007 |
| book | 99 / 100 / 100 / 100 | 1.8 s | 0 | 0 ms | 100 / 100 / 100 / 100 | 0.5 s | 0.026 |
| privacy | 99 / 100 / 100 / 100 | 1.8 s | 0 | 0 ms | 100 / 100 / 100 / 100 | 0.4 s | 0 |
| story → about | 100 / 100 / 100 / 100 | 1.8 s | 0 | 40 ms | 100 / 100 / 100 / 100 | 0.6 s | 0.007 |
| 404 | 99 / 100 / 100 / **66** | 2.0 s | 0 | 10 ms | 100 / 100 / 100 / **66** | 0.4 s | 0 |

What Lighthouse flagged, with the cause:

- **fees.html contrast (desktop):** the small "(max 4)" next to "Small group" in the format switch is
  4.06:1; it needs 4.5:1. To fix in Phase 1.
- **404 SEO 66:** `is-crawlable` fails because the page is `noindex`. That's intended; no fix.
- **Render-blocking CSS** (`styles.css`, about 150 ms on mobile): could improve with inlined critical CSS
  (Phase 6).
- **Unminified CSS / unused CSS:** `styles.css` is 14.7 KB gzipped. Minifying it saves a few KB.
- **Home `uses-responsive-images`:** the hero emblem wastes 17 KB on some screen widths (`sizes` can be
  tightened).
- **404 `lcp-lazy-loaded`:** the footer logo is the largest element on the 404 page and it is lazy-loaded.
- **`uses-long-cache-ttl`:** GitHub Pages serves everything with a 10-minute cache. This can't be changed
  without a custom host or CDN; the `?v=` cache busting already covers updates.
- **`bf-cache`:** "Internal error", which comes from headless Chrome/Edge, not from the site.
- **Home page weight:** 269 KiB in total on mobile.

## d) Structure and links

- **H1:** exactly one per page (404 has one; story.html has none because it's a redirect stub).
- **Skipped heading levels:** none.
- **Hidden headings:**
  - Home has a visually hidden h2 "From our founder". That's fine, it labels the quote section.
  - The "What families tell us" (reviews) and "Policies for parents" headings stay hidden until there's
    content, which is correct.
- **Missing alt text:** none. Decorative images use `alt=""`.
- **Broken links / missing files:** none (checked every href, src and srcset, CSS `url()`, JS imports and
  in-page `#anchors`).
- **Orphan pages:** only `404.html` and `story.html` have no internal links pointing to them, which is
  expected. Every other page is linked from the header or footer on every page.
- **Internal links per page:** home 19, courses 14, about 12, 404 12, book 11, fees 11, privacy 10.
  Nearly all of these are the same nav and footer links. There's little contextual linking between pages.
- **Link text:** no "click here" or "read more"; the WhatsApp float has an `aria-label`.

## e) Images

| File | Format | Size | Pixels | Used on | Notes |
|---|---|---|---|---|---|
| assets/brand/logo-emblem.webp / .png | WebP + PNG fallback | 34 KB / 140 KB | 640×640 | home hero (LCP) | `fetchpriority="high"`, width/height set, srcset with a 400w version (24 KB) |
| assets/brand/logo-emblem-160.webp / .png | WebP + PNG | 7 KB / 22 KB | 160×160 | header, every page | not lazy (above the fold), correct |
| assets/brand/logo-footer.webp / .png | WebP + PNG | 14 KB / 69 KB | 480×390 | footer, every page | `loading="lazy"`, correct |
| assets/brand/logo-main.png | PNG | 68 KB | 512×512 | JSON-LD logo only | fine for schema |
| assets/img/og-image.png | PNG | **218 KB** | 1200×630 | share image, every page | correct size; heavy; says "MATHS" (UK spelling) |
| favicon.ico | ICO | 6 KB | 32×32 | browser default | not linked in `<head>` (browsers still fetch `/favicon.ico`) |
| favicon-32 / favicon-192 / apple-touch-icon | PNG | 2 / 27 / 25 KB | 32 / 192 / 180 | `<link rel=icon>` | no 16px PNG, no manifest |

- No AVIF versions; WebP is used everywhere with PNG fallbacks.
- All `<img>` elements have width and height.
- There are two hidden founder-photo `<img>` slots (`data-cfg-src="founderPhoto"` on home and about), empty
  and hidden today. **The brief says no photo anywhere, so I'll remove them in Phase 1.**

## f) Fonts

All six fonts are self-hosted WOFF2 files with `font-display: swap`. Each is split into Latin and Latin
Extended subsets by `unicode-range`, so a browser downloads only the subsets a page actually uses.

| Font | Role | File(s) | Size | Loaded on |
|---|---|---|---|---|
| Plus Jakarta Sans (variable) | body | latin / latin-ext | 26.7 / 21.2 KB | every page; latin **preloaded** |
| Fraunces (variable: opsz, wght, SOFT, WONK) | headings | latin / latin-ext | **118.2** / 102.8 KB | every page; latin **preloaded** |
| Amita 700 | logo wordmark | latin | 20.3 KB | every page (header) |
| Dancing Script 600 | founder signature | latin | 25.3 KB | home and about |

- Typical first visit: about 165–190 KB of fonts. **Fraunces latin is the single largest file on the site.**
- Since the `'opsz' 24` fix, the site uses one fixed optical size and one SOFT/WONK setting, so the font
  could be cut down ("instanced") to only the weight axis. My estimate is about 40–60 KB instead of 118 KB,
  with the opsz 24 look unchanged. This needs the `fonttools` Python package (Phase 6).

## g) Structured data

| Page | Types | schema.org validator |
|---|---|---|
| `/` | EducationalOrganization (name, url, logo, image, description, areaServed ×6, founder Person, knowsAbout) | **0 errors, 0 warnings** |
| all others | none | n/a |

Missing for Phase 5: WebSite, `sameAs` (Instagram), `contactPoint` (WhatsApp), BreadcrumbList on inner
pages, Service on the landing pages, and BlogPosting on guides. There is no Review or AggregateRating
markup, which is correct since there are no reviews yet.

## h) robots, sitemap, meta tags, icons

- **robots.txt:** `Allow: /` plus the sitemap URL. CSS and JS aren't blocked. ✓
- **sitemap.xml:** 6 URLs (home, courses, about, fees, book, privacy). `lastmod` is the hand-written
  2026-12-06, not generated. 404 and story are correctly excluded.
- **Canonicals:** each indexable page has a self-referencing absolute canonical, driven by `siteUrl` through
  `tools/apply-config.mjs`. ✓
- **Open Graph:** og:title, og:description, og:url, og:type, og:image (1200×630) and og:site_name are on
  every page except story.html. ✓
- **Twitter:** only `twitter:card=summary_large_image`. Title, description and image fall back to the OG
  tags, which X/Twitter accepts.
- **Icons:** 32 px and 192 px PNGs and a 180 px apple-touch-icon; `favicon.ico` sits at the root.
  **Missing:** 16 px PNG and `site.webmanifest`. theme-color is set (`#F4F3EC`).

## i) Content and claims found in the audit (to resolve before rewriting)

| Where | Current text | Issue |
|---|---|---|
| index.html Maths card, "Best for" | "exam prep" | The brief says no exam-prep claims unless confirmed |
| courses.html Maths list | "School exam preparation" | Same |
| fees.html "Every class includes" | "A progress note every month" | The brief says weekly parent updates on WhatsApp |
| courses.html, "How classes work" | Platform line hidden (empty `platform` setting) | The brief says Zoom or Google Meet, so this can be filled in |
| Everywhere | "Maths" | US-facing pages should say "math" |
| assets/img/og-image.png | "MATHS · CODING · AI" | Same; regenerate as "MATH · CODING · AI" |
| privacy.html | Analytics paragraph hidden (`analyticsId` empty) | Will show once analytics is chosen (Phase 7) |

## Fixed limits of GitHub Pages (so we don't chase them)

- No custom headers: cache TTL is 10 minutes, and there's no HSTS or CSP header (a meta CSP is possible).
- No server redirects: old URLs need meta-refresh stubs, like story.html.
- The 404 page is served with a real 404 status ✓.
