# SEO report: tattvagurukul.github.io

The SEO build, Phases 0–9, finished on 2026-12-09. Everything below is live at <https://tattvagurukul.github.io/> and
was checked on the live site unless it says otherwise. The starting point is in `SEO-AUDIT.md`. Ongoing work is in
`SEO-CHECKLIST.md`.

> **Change of plan (after Phase 9, commit `ad08b78`): a minimal main site.** The original pages (home, courses,
> fees, about, book, privacy, 404) look and link as they did before the SEO work. Their improved text (titles,
> descriptions, weekly updates, FAQs, "Math", syllabus names) stays. They no longer have:
> - the "Guides" link (header and footer) or the "Classes" footer column;
> - the course-page links to landing pages, or the home FAQ link to the Indian families page;
> - visible breadcrumbs, or the BreadcrumbList data that went with them.
>
> The 6 landing pages, the guides hub, the 10 guides and the RSS feed stay live, indexable and in `sitemap.xml`,
> with their own header, footer and breadcrumbs (`tools/lib/chrome-*.html`). They link to each other and to the
> original pages, and they're found through the sitemap and Search Console only. Nothing is hidden with CSS:
> the links were taken out of the HTML. `tools/check-original-links.mjs` confirms no original page links to a
> new page, and the live site was checked the same way.

## Before and after

| | Before (Phase 0) | After (Phase 9) |
|---|---|---|
| Indexable pages | 6 | 23 (6 main pages, 6 landing pages, the guides hub, 10 guides) |
| Visible words, all indexable pages | about 2,400 | about 42,900 |
| Pages targeting a search a parent would type | 0 | 17, one primary keyword each (`KEYWORDS.md`) |
| Titles 50–60 characters, descriptions 140–160 | 0 of 6 | 23 of 23 |
| Structured data | one EducationalOrganization, home only | every indexable page (see below) |
| Mobile Lighthouse: Performance | 98–100 | 99–100 on all 23 pages |
| Mobile Lighthouse: Accessibility / Best Practices / SEO | 95–100 / 100 / 100 | 100 / 100 / 100 on all 23 pages |
| LCP / CLS / TBT (mobile, live) | | 1.5–1.8 s / 0–0.038 / 0–100 ms |
| Stylesheet | 68 KiB | 54 KiB (minified by the build) |
| Analytics | none | GoatCounter ready (cookieless), off until you add your code |

Targets were Performance ≥ 95, Accessibility ≥ 95, Best Practices ≥ 95, SEO 100, LCP < 2.5 s, CLS < 0.1 and
TBT < 200 ms. Every page meets every target. Raw reports are in `audit/lighthouse/after/` (local, not committed).

## What each phase did

| Phase | What changed | Commits |
|---|---|---|
| 0 | Audit of the site as it was, plus the audit tools (`tools/seo-audit.mjs`, `tools/check-links.mjs`) | `842d0c0` |
| 1 | Technical SEO: titles, descriptions, canonicals, Open Graph, sitemap with real dates, robots.txt, web manifest, icons, a lighter font, a smaller share image; copy fixes (US "Math", weekly updates) | `b0c403c` |
| 2 | Keyword map (`KEYWORDS.md`), keyword check (`tools/check-keywords.mjs`), page copy rewritten around it | `8a1dfe2`, `0bb41f2` |
| 3 | Six landing pages from Markdown (`content/pages/`): online math tutor (US), maths tutor (UK), IB math tutor, coding classes, AI classes, Indian families abroad. Each has 2,400+ words of real sections, diagrams, FAQs and schema. Footer "Classes" column (now on the new pages only). | `f23436c`, `a252c7d` |
| 4 | `/learn/`: ten guides for parents (2,000–2,700 words on the page), a hub and an RSS feed, all built from `content/learn/`. "Guides" in the header and footer (now on the new pages only). `LEARN-HOWTO.md`. Your Phase 3 answers: founder method line, Hindi option, named AI tools. | `f942fb9`–`9353990` |
| 5 | Structured data for the hand-written pages from the build (`tools/build-ld.mjs`), with one linked organization, website and founder across the site | `aed90cb`, `5eb7435` |
| 6 | CSS minified by the build (`tools/minify-css.mjs`). Screenshots of 5 pages at 2 widths compared pixel by pixel: identical. | `978b29f` |
| 7 | Analytics events, a privacy page that matches, Google/Bing verification settings, IndexNow | `f01b8b0` |
| 8 | `SEO-CHECKLIST.md` | `ad82852` |
| 9 | Verification below, and one HTML fix on the home page | `f34c621` |

## Structured data now on the site

| Pages | Types |
|---|---|
| Home | EducationalOrganization (with `sameAs` Instagram, `contactPoint` WhatsApp, English and Hindi, 6 countries), WebSite, Person (founder, no photo), WebPage, FAQPage |
| About | AboutPage, Person |
| Courses | WebPage, ItemList of 3 Services (Math, Coding, AI) |
| Fees | WebPage, FAQPage |
| Book | ContactPage |
| Privacy | WebPage |
| 6 landing pages | Service, FAQPage, BreadcrumbList |
| Guides hub | CollectionPage with ItemList, BreadcrumbList |
| 10 guides | BlogPosting (author = the founder, publisher = the organization), FAQPage, BreadcrumbList |

FAQ data is read from the questions visible on each page, so it can't drift from the copy. There's no review,
rating, price or address data, because none of those are on the site.

## Verification (Phase 9)

| Check | Result |
|---|---|
| All 23 sitemap pages, the feed, robots.txt, the stylesheet, the IndexNow key file | 200 on the live site; an unknown address gives the 404 page |
| Links and anchors (`tools/check-links.mjs`) | none broken |
| Original pages → new pages (`tools/check-original-links.mjs`, and on the live site) | no links |
| Keyword placement (`tools/check-keywords.mjs`) | 21 of 21 pages pass |
| Headings and JSON-LD (`tools/seo-audit.mjs`) | one H1 per page, no skipped levels, every JSON-LD block parses, every `@id` reference resolves |
| House rules scan (em dashes, "Class 1–10", excluded services, address, founder photo, review schema, hreflang, LocalBusiness) | clean. Two deliberate mentions: the mental math FAQ says the tricks are ordinary arithmetic rather than Vedic math, and the Scratch guide says we teach Scratch and Python when parents ask about Java or C++. Neither promises a service. |
| Schema.org validator | 23 of 23 pages checked live in Phase 5: 0 warnings, 0 errors except 2 on About ("worksFor" had no type). That was fixed in `5eb7435`; the re-check of the 6 main pages was blocked by Google's bot check (see below) |
| W3C HTML validator | 10 pages checked live (6 main pages, 3 landing pages, 1 guide): one error on the home page (a link inside `<figure>` after its caption), fixed in `f34c621` with a pixel-identical layout. The other pages were blocked by the validator's bot check (see below) |
| Lighthouse, mobile, all 23 live pages | see "Before and after" |

**Not finished: blocked by bot checks.** Late in the session, validator.schema.org (Google) and validator.w3.org
began answering with a CAPTCHA. Getting around that isn't allowed, so these were left open:
- the schema re-check of the 6 main pages after the fix;
- W3C checks of the remaining 13 pages: 3 landing pages, the hub and 9 guides. They use the same templates as the
  pages that passed.

To finish them, open <https://validator.schema.org> and <https://validator.w3.org/nu/> in a browser and paste the
page addresses.

## Questions for Abhinav

1. **Fees FAQ:** "Can we switch between one-on-one and group? Yes, you can switch at the start of any month." This was
   on the site before the SEO work, and it's now also in the FAQ structured data. Is it still true?
2. **Accounts only you can create:**
   - Google Search Console and Bing Webmaster Tools: put the codes in `googleSiteVerification` and
     `bingSiteVerification` in `js/content.js`. They stay `REPLACE_ME` until then, and no tag goes on the page.
   - GoatCounter: `analyticsId`.
   - Steps are in `SEO-CHECKLIST.md` §1.
3. **IndexNow** is set up but nothing has been sent. Once the site is verified in Bing, run
   `node tools/indexnow.mjs --all` once.
4. **Email and YouTube** are still empty in `js/content.js`. Their links stay hidden until set.
5. **Reviews:** once parents agree to be quoted, put the reviews on the site. Only then can review data be added.

## Your files

| File | Use it to |
|---|---|
| `SEO-CHECKLIST.md` | set things up once, check before publishing, and review monthly |
| `LEARN-HOWTO.md` | add a guide |
| `KEYWORDS.md` | see which keyword each page targets |
| `README.md` | settings, the build and the tools |
| `content/pages/*.md`, `content/learn/*.md` | edit landing pages and guides (never their HTML) |
| `js/content.js` | change WhatsApp, links, analytics and verification codes |
| `node tools/build.mjs` | rebuild everything before each commit |
