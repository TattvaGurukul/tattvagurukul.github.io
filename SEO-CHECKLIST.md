# SEO checklist: Tattva Gurukul

What to do once, what to check every time you publish, and what to look at each month. The tools mentioned
are in `tools/` and described in `README.md`. Keywords per page are in `KEYWORDS.md`; how to add a guide is in
`LEARN-HOWTO.md`.

> **How the landing pages and guides are found.** The six landing pages, the `/learn/` hub and the guides are for search
> engines. The original pages (home, courses, fees, about, book, privacy, 404) don't link to them, so visitors
> to the main site see it as it was. They are discovered only through `sitemap.xml` and Google Search Console
> / Bing Webmaster Tools. The new pages link to each other and to the original pages. Never add a link from an
> original page to a new page: `node tools/check-original-links.mjs` checks this.

## After every change

Run one command after any change to the site (copy, pages, guides, styles, settings):

```
node tools/publish.mjs -m "What changed, in one line"
```

It stops at the first problem, so nothing broken goes live. In order it:

1. builds everything (pages, guides, structured data, CSS, `sitemap.xml` with dates from git, `robots.txt`);
2. runs the checks: broken links, keywords, house rules (em dashes, "Class 1–10", Math/Maths, no review or
   address data), no visible TODO, structured data parses;
3. confirms the original pages still don't link to the landing pages or `/learn/`;
4. confirms the Google verification file and the IndexNow key file are there and unchanged;
5. commits and pushes to `main`;
6. waits for the GitHub Pages deploy, then fetches each changed file live and checks it matches;
7. tells Bing and the other IndexNow engines which pages changed (answer 200 or 202 = accepted);
8. prints a **GOOGLE SEARCH CONSOLE** list.

**Your one manual step:** open Search Console, paste each URL from that list into **URL Inspection**, and press
**Request indexing**. The list only has new pages and pages whose title, H1, description or a good part of the
text changed; small edits are left out because Google finds them through the sitemap. Google allows about 10
requests a day: if the list says "Tomorrow", do those the next day. Don't resubmit the sitemap: Google rechecks
it by itself.

`node tools/publish.mjs --check` runs only the build and the checks, without committing anything.

## 1. One-time setup (needs your accounts)

- [ ] **Google Search Console:** add `https://tattvagurukul.github.io/` as a URL-prefix property, choose the
      "HTML tag" method, put the code in `googleSiteVerification` in `js/content.js`, run `node tools/build.mjs`,
      commit, push, wait for the deploy, press Verify.
- [ ] **Submit the sitemap** in Search Console: `sitemap.xml`. Also submit `learn/feed.xml` as a second sitemap
      (Search Console accepts RSS feeds), so new guides are found quickly.
- [ ] **Submit each new page with URL Inspection → Request indexing:** the home page, the six landing pages,
      `/learn/` and each of the ten guides. These pages aren't linked from the main site, so this matters.
- [ ] **Bing Webmaster Tools:** import the site from Search Console (quickest), or use `bingSiteVerification`.
- [ ] **IndexNow:** once the site is verified in Bing, run `node tools/indexnow.mjs --all` one time.
- [ ] **GoatCounter:** make a free account and put its code in `analyticsId`. Build, commit, push. The privacy
      page updates itself.
- [ ] **Instagram bio:** link to the site. Add a link to a useful guide in a post now and then.
- [ ] **Optional:** an email address (`links.email`) and a YouTube channel (`links.youtube`) in `js/content.js`.
      Each is added to the footer and to the structured data (`sameAs`) automatically.

## 2. Every time you publish or change a page

**Words**
- [ ] One clear topic per page. The primary keyword (from `KEYWORDS.md`) in the title, the H1, the first
      100 words, one H2 and the description. Written for parents, not for search engines.
- [ ] Title 50–60 characters, description 140–160.
- [ ] "Grades 1–10", never "Class 1–10". "Math" everywhere except the UK page ("Maths").
- [ ] No em dashes (—) in visible text.
- [ ] Only things that are true and offered today. No invented reviews, numbers, results, prices or services.
      Not offered (don't mention): GCSE, SAT, 11+, AP, CBSE, IGCSE, Vedic/abacus, Roblox, Minecraft, C++, Java.
- [ ] Online only: no address, no city, no offline classes.
- [ ] At least 3 links to other pages on the site, and a link to the free demo.
- [ ] A new landing page or guide: link to it only from other landing pages and guides, never from the
      original pages (home, courses, fees, about, book, privacy, 404).

**Build and checks**
- [ ] `node tools/build.mjs`: builds pages, guides, structured data, minified CSS, sitemap and robots.txt.
- [ ] `node tools/check-links.mjs .` → "BROKEN: none".
- [ ] `node tools/check-original-links.mjs` → "no original page links to a landing page or /learn/".
- [ ] `node tools/check-keywords.mjs` → every line ✓ (add new pages to its list).
- [ ] `node tools/seo-audit.mjs` → one H1, no heading skips, JSON-LD parses.
- [ ] Changed `css/styles.css`? Bump `?v=` in every page's stylesheet link (search for `styles.min.css?v=`).
- [ ] Look at the page on a phone-sized window.

**After pushing**
- [ ] Wait for the GitHub Pages deploy (a minute or two), then open the live page.
- [ ] New or important page: check its structured data at <https://validator.schema.org> and
      <https://search.google.com/test/rich-results>.
- [ ] **Submit each new page with URL Inspection → Request indexing** in Search Console (and Bing's "Submit
      URLs"), then `node tools/indexnow.mjs`.

## 3. Every month (about 30 minutes)

- [ ] **Search Console → Performance:** which queries bring parents? Pages with many impressions but few
      clicks need a clearer title and description. Queries you rank 8–20 for are worth a section or a guide.
- [ ] **Search Console → Pages:** fix anything "Not indexed" that should be indexed.
- [ ] **Search Console → Core Web Vitals and HTTPS:** should stay "Good".
- [ ] **GoatCounter:** most visited pages, and which pages lead to WhatsApp and "Book a demo" clicks.
- [ ] **One new guide** for a question parents really ask you (see `LEARN-HOWTO.md`). Link to it from one or
      two related guides or landing pages (not from the original pages), and request indexing.
- [ ] **Refresh one old page:** facts still right, links still work, add what parents asked about recently.
      Set `updated:` in a guide's front matter when you make a real change.

## 4. Every few months

- [ ] Lighthouse (Chrome DevTools → Lighthouse, mobile) on the home page, one landing page and one guide.
      Targets: Performance ≥ 95, Accessibility ≥ 95, Best Practices ≥ 95, SEO 100; LCP < 2.5 s, CLS < 0.1,
      TBT < 200 ms.
- [ ] Check every source link in the guides still opens.
- [ ] Review `KEYWORDS.md`: new searches parents use, pages that compete with each other for the same query.

## 5. When things change

- **Real reviews from parents:** with permission, put them on the page (first name or initials, child's grade,
  country). Only then can review or rating structured data be added, and only for reviews shown on the page.
- **A new service** (for example a new subject or grade range): update `KEYWORDS.md` first, then the courses
  page, the relevant landing page, the FAQs and the structured data descriptions in `tools/build-ld.mjs`.
- **A custom domain:** set `siteUrl` in `js/content.js`, run `node tools/build.mjs`, set up the domain in the
  GitHub Pages settings, add the new domain in Search Console and Bing, submit the sitemap again. Canonicals,
  structured data, the sitemap, robots.txt and 404 paths all follow `siteUrl`.
- **Prices made public:** add them to `fees.html` and, only then, offers with prices in structured data.

## 6. Never

- Keyword stuffing, hidden text, or pages written only for search engines (such as one thin page per city).
- Fake or bought reviews, ratings or testimonials.
- Buying links, or link swaps with unrelated sites.
- Copying text from other sites.
- Renaming or deleting a page's URL without a redirect plan (GitHub Pages can't redirect on its own; keep a small
  page at the old address that links to the new one, as `story.html` does).
