# Tattva Gurukul website: standing instructions

Static site on GitHub Pages (`main` branch, root folder) at https://tattvagurukul.github.io/. Tools are in
`tools/` (see `README.md`); SEO routine in `SEO-CHECKLIST.md`; keywords per page in `KEYWORDS.md`.

## Finish every change with the publish routine

- After ANY change to the website (copy, pages, guides, styles, settings in `js/content.js`), finish by running

  ```
  node tools/publish.mjs -m "<clear one-line message>"
  ```

  and show the user its output, including the SUMMARY and the GOOGLE SEARCH CONSOLE list.
- Never report a change as done until step f of that output confirms the changed files are live. If it stops
  at any step, fix the cause (or tell the user why you can't) and run it again. Don't skip or weaken a check
  to get past it.
- `node tools/publish.mjs --check` builds and checks without committing, for a look before publishing.

## Adding a guide

Follow `LEARN-HOWTO.md`: write `content/learn/<slug>.md`, never the HTML in `learn/`. Add the page to the
list in `tools/check-keywords.mjs` and `KEYWORDS.md`.

## House rules for all copy

- Honest claims only: nothing that isn't true and offered today. No fake or invented reviews, testimonials,
  ratings, numbers, results, prices or services.
- No em dashes (—) in visible copy (titles, descriptions and alt text included).
- "Grades 1–10", never "Class 1–10". (The India grade comparison on the Indian-families page is the exception.)
- "Math" everywhere; "Maths" only on the UK page (`maths-tutor-uk/`).
- No founder photo.
- Online only: no address, city or offline classes.

`tools/check-house-rules.mjs` (run by publish) catches the mechanical ones; the rest is on you.

## Keep the main site minimal

The original pages (index, courses, fees, about, book, privacy, 404, story) must never link to a landing page or
a `/learn/` page. Those pages are found through the sitemap and Search Console only.

## Never

- Never delete or edit `google6d2778c4c1cccd5b.html` (Google verification) or `c5ca6de48e9d11c18b3dc1e32beaf26a.txt`
  (IndexNow key). Publish fails if either changes.
- Don't tell the user to resubmit the sitemap in Search Console: Google rechecks it by itself. Their only manual
  step is "Request indexing" for the URLs in the publish output's GOOGLE SEARCH CONSOLE list.
