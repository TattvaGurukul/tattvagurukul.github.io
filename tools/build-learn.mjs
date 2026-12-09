#!/usr/bin/env node
/*
 * Builds the guides for parents:
 *   content/learn/<slug>.md  →  learn/<slug>/index.html   (one article each)
 *                            →  learn/index.html          (the hub, grouped by category)
 *                            →  learn/feed.xml            (RSS, newest first)
 *
 *   node tools/build-learn.mjs        (tools/build.mjs runs it)
 *
 * How to write a guide: see LEARN-HOWTO.md.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { render, frontMatter, inline } from './lib/md.mjs'
import { root, site, attr, plain, words, esc, head, chromeHeader, chromeFooter, cta, toc as tocNav, write, breadcrumbLd, faqLd } from './lib/site.mjs'

const CATEGORIES = ['Math', 'Coding', 'AI', 'For parents']
const AUTHOR = { name: 'Abhinav', role: 'Founder, Tattva Gurukul', note: 'PhD researcher in AI' }
const fmtDate = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
const FEED = `<link rel="alternate" type="application/rss+xml" title="Tattva Gurukul: guides for parents" href="${site}/learn/feed.xml">\n`

const dir = join(root, 'content/learn')
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.md')) : []

// ---------- Read every guide first (related links need all titles) ----------
const guides = files.map((file) => {
  const { data: d, body } = frontMatter(readFileSync(join(dir, file), 'utf8'))
  for (const k of ['slug', 'title', 'description', 'h1', 'crumb', 'category', 'lead', 'published']) {
    if (!d[k]) throw new Error(`${file}: front matter needs "${k}"`)
  }
  if (!CATEGORIES.includes(d.category)) throw new Error(`${file}: category must be one of ${CATEGORIES.join(', ')}`)
  if (d.title.length < 50 || d.title.length > 60) console.warn(`  ! ${file}: title is ${d.title.length} characters (aim for 50–60)`)
  if (d.description.length < 140 || d.description.length > 160) console.warn(`  ! ${file}: description is ${d.description.length} characters (aim for 140–160)`)
  const prefix = '../../'
  const r = render(body, { prefix, flat: true })
  return { file, d, ...r, prefix, url: `${site}/learn/${d.slug}/`, minutes: Math.max(1, Math.round(words(r.html) / 220)) }
}).sort((a, b) => b.d.published.localeCompare(a.d.published) || (+a.d.order || 99) - (+b.d.order || 99))

const bySlug = Object.fromEntries(guides.map((g) => [g.d.slug, g]))

function guideCard(g, prefix) {
  return `<a class="band-card band-link" href="${prefix}learn/${g.d.slug}/"><p class="card-kicker">${g.d.category} · ${g.minutes} min read</p><h3>${inline(g.d.h1, prefix)}</h3><p>${inline(g.d.description, prefix)}</p><span class="link-arrow" aria-hidden="true">Read the guide →</span></a>`
}

// ---------- Articles ----------
for (const g of guides) {
  const { d, prefix, url } = g
  const internal = (g.html.match(/href="\.\.\/\.\.\/[^"#]/g) || []).length
  if (internal < 3) console.warn(`  ! ${g.file}: only ${internal} internal links (aim for 3 or more)`)
  const sources = (d.sources || []).map((s) => { const [t, u] = s.split('|').map((x) => x.trim()); return `<li><a href="${u}" rel="noopener">${inline(t, prefix)}</a></li>` })
  if (!sources.length) console.warn(`  ! ${g.file}: no sources listed`)
  const toc = [...g.toc, ...(sources.length ? [{ id: 'sources', text: 'Sources' }] : [])]
  const updated = d.updated && d.updated !== d.published ? d.updated : null
  const related = (d.related || []).map((s) => { if (!bySlug[s]) throw new Error(`${g.file}: related guide "${s}" not found`); return guideCard(bySlug[s], prefix) })
  const relatedPages = (d.relatedPages || []).map((r) => {
    const [href, title, text] = r.split('|').map((s) => s.trim())
    return `<a class="band-card band-link" href="${href.replace(/^~\//, prefix)}"><p class="card-kicker">Our classes</p><h3>${inline(title, prefix)}</h3><p>${inline(text, prefix)}</p><span class="link-arrow" aria-hidden="true">See the classes →</span></a>`
  })
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      breadcrumbLd([['Home', `${site}/`], ['Guides', `${site}/learn/`], [d.crumb, url]]),
      {
        '@type': 'BlogPosting',
        '@id': `${url}#article`,
        headline: plain(d.h1),
        description: plain(d.description),
        url,
        mainEntityOfPage: url,
        image: `${site}/assets/img/og-image.jpg`,
        datePublished: d.published,
        dateModified: updated || d.published,
        inLanguage: 'en',
        articleSection: d.category,
        wordCount: words(g.html),
        author: { '@type': 'Person', '@id': `${site}/#founder`, name: AUTHOR.name, jobTitle: AUTHOR.role, description: AUTHOR.note, url: `${site}/about.html` },
        publisher: { '@type': 'EducationalOrganization', '@id': `${site}/#organization`, name: 'Tattva Gurukul', url: `${site}/`, logo: { '@type': 'ImageObject', url: `${site}/assets/brand/logo-main.png` } },
      },
      ...faqLd(g.faqs),
    ],
  }
  const book = `book.html${d.subject ? `?subject=${d.subject}` : ''}`
  const html = `${head({ title: d.title, description: d.description, url, prefix, ogType: 'article', ld, extra: `<meta property="article:published_time" content="${d.published}">\n${updated ? `<meta property="article:modified_time" content="${updated}">\n` : ''}${FEED}` })}
<body>
<!-- Generated by tools/build-learn.mjs from content/learn/${g.file}. Edit that file, not this one. -->
${chromeHeader(prefix, 'learn/', 'true')}

<main id="main" data-page="article">
  <article>
  <section class="page-head article-head">
    <div class="container">
      <nav class="breadcrumbs" aria-label="Breadcrumb"><ol><li><a href="${prefix}">Home</a></li><li><a href="${prefix}learn/">Guides</a></li><li><span aria-current="page">${inline(d.crumb, prefix)}</span></li></ol></nav>
      <p class="eyebrow">${d.category}</p>
      <h1>${inline(d.h1, prefix)}</h1>
      <p class="lead">${inline(d.lead, prefix)}</p>
      <div class="byline">
        <picture><source srcset="${prefix}assets/brand/logo-emblem-160.webp" type="image/webp"><img class="byline-mark" src="${prefix}assets/brand/logo-emblem-160.png" width="48" height="48" alt=""></picture>
        <p><span class="byline-name">By <a href="${prefix}about.html" rel="author">${AUTHOR.name}</a>, ${AUTHOR.role} · ${AUTHOR.note}</span>
        <span class="byline-meta">Published <time datetime="${d.published}">${fmtDate(d.published)}</time>${updated ? ` · Updated <time datetime="${updated}">${fmtDate(updated)}</time>` : ''} · ${g.minutes} min read</span></p>
      </div>
${tocNav(toc)}
    </div>
  </section>

  <section class="section article-body" aria-label="Article">
    <div class="container"><div class="longform">
${g.html}
${sources.length ? `<h2 id="sources">Sources</h2>\n<ol class="sources">\n${sources.join('\n')}\n</ol>` : ''}
    </div></div>
  </section>
  </article>

${related.length || relatedPages.length ? `  <section class="section section-alt" aria-labelledby="related-title">
    <div class="container">
      <div class="section-head"><h2 id="related-title">Keep reading</h2></div>
      <div class="band-grid">
${[...related, ...relatedPages].join('\n')}
      </div>
    </div>
  </section>
` : ''}
${cta(prefix, { title: d.ctaTitle, text: d.ctaText, book })}
</main>

${chromeFooter(prefix)}
</body>
</html>
`
  write(`learn/${d.slug}/index.html`, html)
  console.log(`guide: learn/${d.slug}/ (${words(g.html)} words, ${g.toc.length} sections, ${internal} internal links, ${sources.length} sources)`)
}

// ---------- Hub ----------
{
  const prefix = '../'
  const url = `${site}/learn/`
  const title = 'Parent Guides to Kids\' Math, Coding and AI | Tattva Gurukul'
  const description = 'Clear, practical guides for parents: helping your child understand math, choosing coding and AI classes, using AI for homework, and choosing an online tutor.'
  const groups = CATEGORIES.map((c) => [c, guides.filter((g) => g.d.category === c)]).filter(([, list]) => list.length)
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      breadcrumbLd([['Home', `${site}/`], ['Guides', url]]),
      {
        '@type': 'CollectionPage',
        '@id': `${url}#page`,
        name: plain(title.replace(/ \| Tattva Gurukul$/, '')),
        description,
        url,
        isPartOf: { '@type': 'WebSite', '@id': `${site}/#website`, url: `${site}/`, name: 'Tattva Gurukul' },
        mainEntity: { '@type': 'ItemList', itemListElement: guides.map((g, i) => ({ '@type': 'ListItem', position: i + 1, url: g.url, name: plain(g.d.h1) })) },
      },
    ],
  }
  const html = `${head({ title, description, url, prefix, ld, extra: FEED })}
<body>
<!-- Generated by tools/build-learn.mjs from content/learn/*.md. Edit those files, not this one. -->
${chromeHeader(prefix, 'learn/')}

<main id="main" data-page="learn">
  <section class="page-head">
    <div class="container">
      <nav class="breadcrumbs" aria-label="Breadcrumb"><ol><li><a href="${prefix}">Home</a></li><li><span aria-current="page">Guides</span></li></ol></nav>
      <p class="eyebrow">Guides for parents</p>
      <h1>Guides for parents: math, coding and AI</h1>
      <p class="lead">Practical, honest answers to the questions parents ask us most: how to help with math at home, when to start coding, how children should use AI, and how to choose a tutor. Written by our founder, a PhD researcher in AI.</p>
      <p class="feed-link"><a href="${prefix}learn/feed.xml">Follow new guides by RSS</a></p>
    </div>
  </section>

${groups.map(([c, list], i) => `  <section class="section${i % 2 ? ' section-alt' : ''}" aria-labelledby="cat-${c.toLowerCase().replace(/\W+/g, '-')}">
    <div class="container">
      <div class="section-head"><h2 id="cat-${c.toLowerCase().replace(/\W+/g, '-')}">${c === 'For parents' ? 'Choosing classes and tutors' : `${c} guides`}</h2></div>
      <div class="band-grid">
${list.map((g) => guideCard(g, prefix)).join('\n')}
      </div>
    </div>
  </section>`).join('\n\n')}

${cta(prefix)}
</main>

${chromeFooter(prefix)}
</body>
</html>
`
  write('learn/index.html', html)
  console.log(`hub: learn/ (${guides.length} guides)`)
}

// ---------- RSS ----------
{
  const rfc = (d) => new Date(d + 'T09:00:00Z').toUTCString()
  const items = guides.map((g) => `  <item>
    <title>${esc(plain(g.d.h1))}</title>
    <link>${g.url}</link>
    <guid isPermaLink="true">${g.url}</guid>
    <pubDate>${rfc(g.d.published)}</pubDate>
    <category>${esc(g.d.category)}</category>
    <description>${esc(plain(g.d.description))}</description>
  </item>`)
  write('learn/feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Tattva Gurukul: guides for parents</title>
  <link>${site}/learn/</link>
  <atom:link href="${site}/learn/feed.xml" rel="self" type="application/rss+xml"/>
  <description>Practical guides for parents on math, coding and AI for kids.</description>
  <language>en</language>
  ${guides.length ? `<lastBuildDate>${rfc(guides.map((g) => g.d.updated || g.d.published).sort().pop())}</lastBuildDate>` : ''}
${items.join('\n')}
</channel>
</rss>
`)
  console.log('feed: learn/feed.xml')
}
