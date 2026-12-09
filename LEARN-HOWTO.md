# How to add a guide to /learn/

Guides are written in Markdown in `content/learn/`, one file per guide. The build turns each file into a
page at `learn/<slug>/`, and updates the hub (`learn/index.html`), the RSS feed (`learn/feed.xml`) and
`sitemap.xml`. You never edit the HTML in `learn/` by hand: it is rebuilt every time.

## 1. Copy an existing guide

Copy any file in `content/learn/` and rename it to the new slug, for example
`content/learn/long-division-made-simple.md`. The slug becomes the URL, so keep it short, lowercase, with
hyphens, and include the main keyword.

## 2. Fill in the front matter

The block between the two `---` lines at the top:

| Field | Required | What it is |
|---|---|---|
| `slug` | yes | Same as the file name, without `.md`. The page lives at `/learn/<slug>/`. |
| `title` | yes | The browser tab and Google title. 50–60 characters, ends with ` \| Tattva Gurukul`. |
| `description` | yes | The Google snippet. 140–160 characters. Plain, warm, says what the reader gets. |
| `h1` | yes | The big heading on the page. Can be longer and friendlier than the title. |
| `crumb` | yes | Short name for breadcrumbs ("Home › Guides › …"). |
| `category` | yes | One of `Math`, `Coding`, `AI`, `For parents`. Decides the hub section. |
| `lead` | yes | One or two sentences under the H1. |
| `published` | yes | `YYYY-MM-DD`. |
| `updated` | no | `YYYY-MM-DD`, when you make a real change later. Shown as "Updated …". |
| `order` | no | The hub lists newest guides first; among guides published the same day, lower `order` comes first. |
| `subject` | no | `maths`, `coding` or `ai`: preselects the subject on the booking link in the closing box. |
| `related` | no | A list of other guide slugs (2–3), shown as "Keep reading". |
| `relatedPages` | no | A list of `~/path \| Title \| One line`, shown with the related guides. |
| `sources` | yes | A list of `Title \| https://…`. Use official or well-known sources you have opened yourself. |
| `ctaTitle`, `ctaText` | no | Change the wording of the closing box. |

If a value contains `: ` (colon and space), wrap the whole value in double quotes.

## 3. Write the body

Normal Markdown, plus a few extras:

- `## Heading {#id}` starts a section and adds it to the table of contents. The `{#id}` is the anchor.
- `### Heading` is a sub-heading inside a section.
- Links to other pages on the site start with `~/`, for example `[book a free demo class](~/book.html?subject=maths)`
  or `[fractions guide](~/learn/teach-fractions-at-home/)`. The build turns `~/` into the right relative path.
- Tables use the usual `| a | b |` form.
- Fenced blocks:
  - `:::faq` … `:::` with `### Question` and an answer under each. These also become FAQ data for Google.
  - `:::steps` … `:::` with `### Step title` and text: numbered step cards.
  - `:::cards` … `:::` with `### Card title` and text: a grid of cards.
  - `:::note` … `:::` for a highlighted note.
- Diagrams: an inline `<figure class="worked"><svg viewBox="0 0 480 …">…</svg><figcaption>…</figcaption></figure>`.
  Keep the viewBox 480 wide and text at least 22 units so it stays readable on phones. Give the SVG
  `role="img"` and an `aria-label` that says what the picture shows.
- Code: `<pre><code>…</code></pre>`.

## 4. House rules

- Simple, warm, parent-friendly words. No em dashes (—).
- "Grades 1–10", never "Class 1–10". "Math" (US spelling) everywhere except the UK page.
- At least 3 links to other pages on the site (landing pages, `book.html`, other guides).
- Guides are found through the sitemap and Search Console, not through the main site: the original pages
  (home, courses, fees, about, book, privacy) never link to `/learn/`. Link a new guide from other guides only.
- Only facts you can back up with a source, and only services we really offer. No invented reviews,
  results, prices or claims. If you are unsure, leave it out.
- Write until the guide is complete; don't pad to reach a word count.

## 5. Build and check

```
node tools/build.mjs            # builds everything; warns about title/description length, few links, no sources
node tools/check-links.mjs .    # every link and anchor must resolve ("BROKEN: none")
node tools/check-original-links.mjs   # the original pages must not link to the guides
node tools/check-keywords.mjs   # add the new guide to the KEYWORDS list in this file first
node tools/seo-audit.mjs        # word counts, headings, structured data
```

Open the page locally (`python -m http.server 8000`, then http://localhost:8000/learn/<slug>/) and check
it on a phone-sized window too. Then add a row for the guide to section 3 of `KEYWORDS.md`.

## 6. Publish

```
git add content/learn/<slug>.md learn/ sitemap.xml KEYWORDS.md tools/check-keywords.mjs
git commit -m "Guide: <title>"
git push
```

GitHub Pages publishes it within a few minutes. Then, in Google Search Console, submit the new page with
URL Inspection → Request indexing (and in Bing, "Submit URLs"), and run `node tools/indexnow.mjs`.
