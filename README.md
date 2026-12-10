# Tattva Gurukul website

Live 1:1 online classes in Maths, Coding and AI for Grades 1–10.
Plain HTML, CSS and JavaScript (ES modules). No framework, no npm packages and no build step:
the folder is the website.

```
index.html  courses.html  about.html  story.html (redirects to about.html)  fees.html  book.html  privacy.html  404.html
css/styles.css              the one stylesheet (colours and fonts at the top); the build writes css/styles.min.css, which pages load
js/content.js               ← your settings: WhatsApp, links, prices, Formspree, domain
js/main.js                  menu, page swaps, WhatsApp links, fade-up, card tilt
js/whatsapp.js              builds the WhatsApp links
js/pages/fees.js, book.js   the format and currency switches; the booking page
assets/brand/               logos and icons
assets/img/                 photos and the social-sharing image
assets/fonts/               Amita (wordmark), Dancing Script (signature), Fraunces, Plus Jakarta Sans as .woff2 (self-hosted) + their licences
tools/publish.mjs           run after EVERY change: build, all checks, commit, push, live check, IndexNow, Search Console list
tools/build.mjs             run before every commit: settings into pages, sitemap.xml (dates from git), robots.txt
tools/build-pages.mjs       the landing pages: content/pages/<slug>.md → <slug>/index.html (run by build.mjs)
tools/build-learn.mjs       the guides: content/learn/<slug>.md → learn/<slug>/, plus learn/index.html and learn/feed.xml (see LEARN-HOWTO.md)
tools/lib/site.mjs          shared header, footer, head and schema helpers for both builders
tools/minify-css.mjs        css/styles.css (edit this) → css/styles.min.css (what pages load), run by build.mjs
tools/build-ld.mjs          structured data (JSON-LD) for index, about, courses, fees, book, privacy (run by build.mjs)
tools/indexnow.mjs          tells Bing and other IndexNow engines which pages changed (see "Search Console, Bing and IndexNow")
tools/lib/md.mjs            the small Markdown renderer it uses (format described at the top of the file)
tools/check-keywords.mjs    checks each page's main keyword placement (see KEYWORDS.md)
content/pages/*.md          the six landing pages: edit these, never the generated <slug>/index.html
tools/apply-config.mjs      the settings step of the build (see "Fill in your details")
tools/seo-audit.mjs         SEO audit of the static HTML (see SEO-AUDIT.md)
tools/check-links.mjs       finds broken links and missing files: node tools/check-links.mjs .
tools/check-original-links.mjs  checks the original pages don't link to the landing pages or /learn/
tools/check-house-rules.mjs no em dashes, no "Class N", "Maths" only on the UK page, no review or address data
tools/check-jsonld.mjs      every JSON-LD block on every page parses
tools/lib/chrome-*.html     the header and footer of the landing pages and guides (not of the original pages)
sitemap.xml  robots.txt  favicon.ico  site.webmanifest   (sitemap.xml and robots.txt are generated)
```

---

## Run it on your computer

The pages use JavaScript modules, which browsers only load from a web server (not from a
double-clicked file). From this folder, run either:

```
python -m http.server 8000
npx serve .
```

and open <http://localhost:8000>. Stop it with Ctrl+C.

---

## Fill in your details (do this before going live)

1. Open **`js/content.js`** and fill in everything marked `TODO`:
   - `siteUrl`: your domain, e.g. `https://www.tattvagurukul.com` (no slash at the end)
   - `whatsappNumber`: digits with country code, e.g. `919876543210`
   - `links`: Instagram, YouTube, email
   - `prices`: see below
   - `platform`, `minAge`, `curriculum` (courses page), `policies` (fees FAQ), `recordingPolicy`
     (home stats): each line or question stays hidden until it is filled in. There is no founder photo on purpose: the emblem stands in its place
   - `formspreeEndpoint`: optional, see below
2. Run the build, from this folder (needs Node.js 18+; no packages):
   ```
   node tools/build.mjs
   ```
   It runs `tools/apply-config.mjs`, which copies the domain, the WhatsApp number and the links into every page
   (folders included), then regenerates `sitemap.xml` (each page dated by its last git commit) and
   `robots.txt`, so search engines and visitors without JavaScript see the same details. It tells you
   which settings are still empty, and it is safe to run again after every change.
   (Without it, the site still works for normal visitors: JavaScript reads `content.js` directly.)
3. Check that no visitor can see a "TODO":
   ```
   node tools/check-todo.mjs
   ```
   It fails, with a list, if "TODO" is in any page's visible text or attributes, or in a value in `content.js`.
4. Search the folder for `TODO` to find the text still to check: the course lists on
   `courses.html`, the FAQ answers on `fees.html` and the `privacy.html` page are drafts written
   from your brief. They are marked with HTML comments, so nothing shows on the site.

### Prices

There are no named plans. The fees page shows one card: "Fees depend on your child's grade and the class
format", with an "Ask fees on WhatsApp" button that fills in the chosen format. Classes are 45–60 minutes.

To show a starting fee on that card, enter plain numbers per class format and currency in `js/content.js`.
`oneOnOne` is one-on-one classes; `group` is small groups of up to 4 (the fee per child):

```js
prices: {
  oneOnOne: { from: { INR: 800, USD: 15, CAD: 20 } },   // shown as "From ₹800 / class"
  group:    { from: { INR: 500, USD: 10, CAD: 13 } },
},
defaultFormat: 'oneOnOne',
```

(Those numbers are only an example of the format.) Anything left `null` shows no "From" line. The
format switch (One-on-one | Small group) always shows; the currency switch appears once the chosen
format has a fee in some currency.

### Booking form (optional)

`book.html` always has the WhatsApp button. The form under it appears only when
`formspreeEndpoint` is set: create a free form at <https://formspree.io>, copy its endpoint
(`https://formspree.io/f/…`) into `content.js`, and the form shows up and sends to your email.

---

### Visitor counts (optional)

The site can count visits with [GoatCounter](https://www.goatcounter.com): free for small sites, no cookies,
no personal data, so no cookie banner is needed. Make an account, pick a code (e.g. `tattvagurukul` for
tattvagurukul.goatcounter.com) and put it in `analyticsId` in `js/content.js`. It then counts every page view,
and these clicks as events (under "Events" on your GoatCounter dashboard):

- `whatsapp: Math (courses)`: a WhatsApp button, its subject, and the page;
- `demo: cta (online-math-tutor)`: a link to the booking page, where on the page it was (header, top, body, cta,
  footer), and the page;
- `form: sent (book)`: the booking form sent successfully;
- `link: instagram (home)`: Instagram, YouTube, email or the guides' RSS feed.

`privacy.html` mentions GoatCounter by itself once `analyticsId` is set. Run `node tools/build.mjs` afterwards so the
privacy page is right for visitors without JavaScript too. Empty `analyticsId` turns it off and loads no outside
script. GoatCounter never counts visits from localhost.

### Search Console, Bing Webmaster Tools and IndexNow

1. **Google Search Console:** add the property `https://tattvagurukul.github.io/`, choose the "HTML tag" method,
   and copy only the code from `content="…"` into `googleSiteVerification` in `js/content.js`. Run
   `node tools/build.mjs`, commit, push, wait for the deploy, then press Verify. Then submit `sitemap.xml`.
2. **Bing Webmaster Tools:** the same with `bingSiteVerification` (Bing's tag is `msvalidate.01`), or import the
   site from Search Console.
3. **IndexNow** (Bing and others; not Google): the key is in `indexNowKey`, and the file `<key>.txt` at the site
   root proves the site is yours. After a push has deployed, run `node tools/indexnow.mjs` to send the pages
   changed in the last commit (`--all` for every page, `--dry-run` to only show them).

## Replace the placeholder images

Drop your files in with **exactly these names** and they are used everywhere:

| File | Used for | Placeholder size |
|---|---|---|
| `assets/brand/logo-emblem-160.png` + `.webp` | header logo (shown at 52×52) | 160×160, transparent |
| `assets/brand/logo-emblem.png` + `logo-emblem.webp` (640) + `logo-emblem-400.webp` | home page hero | 640×640, transparent |
| `assets/brand/logo-footer.png` + `.webp` | footer logo (shown 220 px wide, rounded) | 480×390 |
| `assets/brand/logo-main.png` | structured data for Google | 512×512 |
| `assets/img/og-image.png` | link previews (WhatsApp, social) | 1200×630 |

The logos were cropped from your original logo files (still in the first git commit). If you replace a
PNG, replace its `.webp` too, or delete the `<source … .webp>` line next to it in the HTML.
Icons: `assets/brand/favicon-32.png`, `favicon-192.png`, `apple-touch-icon.png` (180×180) and `favicon.ico`.

Photos: there are none yet (the old placeholders are gone). Look for `<!-- PHOTO:` comments in
`index.html` and `about.html` for where a real class photo and a founder photo can go.

Parent reviews and student projects: add them to `reviews` and `projects` in `js/content.js`.
Each section stays hidden until its list has at least one real entry.

---

## Edit text

Each page is a plain HTML file; edit the text between the tags. The **header, footer and
floating WhatsApp button are the same in all 8 pages**: if you change one, make the same change
in each file (a find-and-replace across files in your editor does it). The landing pages and guides are
different: their header and footer (which add "Guides" and a "Classes" column) come from
`tools/lib/chrome-header.html` and `chrome-footer.html`, and `node tools/build.mjs` applies them.

Parent reviews: add real ones on `index.html` where it says `<!-- REVIEWS: add real parent reviews here -->`.

---

## Small transitions (transitions.dev)

A few free transitions from [transitions.dev](https://transitions.dev) by Jakub Antalik:

| Where | Transition | Code |
|---|---|---|
| Fees: the FAQ | **Accordion**: the answer grows open, the chevron flips. Still a native `<details>`, so it works without JS and with the keyboard. | `fees.js`, `.t-acc` |
| Fees: INR / USD / CAD / GBP / AED / AUD switch | **Tabs sliding**: the dark pill slides to the chosen currency | `fees.js`, `.t-tabs-pill` |
| Fees: prices | **Number pop-in**: changed digits pop in; a switch to or from "Ask for fees" just cross-fades | `fees.js`, `.t-digit-*` |
| Home: the hero heading | **Texts reveal**: rises in once, on the first load only (not after page swaps) | `.t-stagger-intro` in CSS |
| "Read our story", "Explore …", "See all courses", "Ask about … on WhatsApp" | **Learn more hover**: the chevron slides and opens | `.t-learn`, CSS only |
| Book: the form | **Error state shake** on empty fields (the error stays until the field is filled); **Success check** inside a **Toast** after it is sent | `book.js`, `.t-input`, `.toast` |
| Home: course cards | **3D tilt** toward the mouse, at most ±4°; mouse and trackpad only, never on touch | `main.js` (`TILT_MAX`), `.t-tilt` |

- **Timings** are the CSS variables at the top of the transitions block, near the end of
  `css/styles.css` (`--acc-*`, `--tabs-*`, `--digit-*`, `--stagger-*`, `--learn-*`, `--shake-*`,
  `--check-*`, `--toast-*`, `--tilt-*`). The values are the library's own defaults.
- **Reduced motion:** every one of them jumps straight to its end state.
- They are set up again after every page swap, so they work however a page was reached.
- Size: about 27 KB more CSS and JS in total, about 7 KB gzipped. The fees and book code loads only on
  those two pages.

---

## Put it online

### Netlify (drag and drop)
1. Go to <https://app.netlify.com/drop> and sign in.
2. Drag **this whole folder** onto the page. It is live in a few seconds.
3. Add your domain under *Domain management*, then set `siteUrl` and run `node tools/apply-config.mjs`
   (and drag the folder again).

`404.html` is picked up automatically.

### GitHub Pages
1. Create a repository and upload the contents of this folder (*Add file → Upload files*).
2. *Settings → Pages → Deploy from a branch → `main` / root*.
3. Best with your own domain (*Settings → Pages → Custom domain*) or a `username.github.io`
   repository: the 404 page uses links from the site root (`/`), which point to the wrong place
   on a `username.github.io/repository/` address. Every other page works anywhere.

Only `README.md` and `tools/` are not needed online; uploading them does no harm.

---

## Checked

- Pages at 375, 768, 1024 and 1440 px wide: no sideways scrolling, one `h1` each, every image with
  `alt`, `width` and `height`.
- Lighthouse: 90+ in all four categories on every page (desktop and mobile, local server), except
  SEO on `404.html`, which is marked `noindex` on purpose.
- JavaScript disabled (normal links, menu open, nothing hidden); keyboard menu (Esc
  closes) and FAQ.
- The transitions: each one plays and lands correctly, works again after page swaps, and is
  instant under reduced motion. The tilt ignores touch. The FAQ still opens with the keyboard and
  without JS.
- Not yet tested: Firefox and Safari (macOS / iPhone). Worth a quick click-through on an iPhone
  before launch.

---

## Credits

- **Transitions.dev** by Jakub Antalik, <https://transitions.dev>
  (<https://github.com/Jakubantalik/transitions.dev>): Accordion, Tabs sliding, Number pop-in,
  Texts reveal, Learn more hover, Error state shake, Success check, Toast open/close and 3D tilt,
  adapted to this site's markup and colours. Free transitions, licensed for personal and commercial
  use; the licence does not allow redistributing the library itself
  (<https://transitions.dev/terms.html>).
- Fonts **Amita**, **Dancing Script**, **Fraunces** and **Plus Jakarta Sans** (from Google Fonts), self-hosted under the SIL Open Font
  License; the licences are in `assets/fonts/`.

