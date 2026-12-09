#!/usr/bin/env node
/*
 * Builds the landing pages: content/pages/<slug>.md → <slug>/index.html
 *
 *   node tools/build-pages.mjs        (tools/build.mjs runs it first)
 *
 * The header, footer and WhatsApp button are copied from about.html, so a change there reaches every
 * generated page on the next build. Each page gets its title, description, canonical, Open Graph tags,
 * visible breadcrumbs, a table of contents, related pages, a booking band, and JSON-LD
 * (BreadcrumbList, Service and FAQPage). The format of the .md files is described in tools/lib/md.mjs
 * and in LEARN-HOWTO.md.
 */
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { render, frontMatter, inline } from './lib/md.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'js/content.js'), 'utf8')
const { CONFIG } = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(source))
const site = String(CONFIG.siteUrl || '').replace(/\/+$/, '')

const COUNTRIES = { US: 'United States', GB: 'United Kingdom', CA: 'Canada', AE: 'United Arab Emirates', AU: 'Australia', IN: 'India' }
const attr = (s) => String(s).replace(/&(?![a-z]+;|#\d+;)/g, '&amp;').replace(/"/g, '&quot;')
const plain = (s) => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&')

// ---------- Shared chrome from about.html ----------
const about = readFileSync(join(root, 'about.html'), 'utf8')
const cssHref = about.match(/<link rel="stylesheet" href="([^"]+)">/)[1]
const header = about.slice(about.indexOf('<a class="skip-link"'), about.indexOf('</header>') + '</header>'.length)
const footer = about.slice(about.indexOf('<footer'), about.indexOf('</body>')).trimEnd()

/** Makes the relative links of about.html work from a page `depth` folders down. */
function relocate(html, prefix) {
  return html
    .replace(/\saria-current="page"/g, '')
    .replace(/\s(href|src|srcset)="([^"]*)"/g, (m, a, v) => {
      if (/^(https?:|#|\/|mailto:|tel:|data:)/.test(v)) return m
      return ` ${a}="${v === './' ? prefix : prefix + v}"`
    })
}

function page(file) {
  const { data: d, body } = frontMatter(readFileSync(join(root, 'content/pages', file), 'utf8'))
  for (const k of ['slug', 'title', 'description', 'crumb', 'h1', 'lead', 'serviceName', 'serviceType']) {
    if (!d[k]) throw new Error(`${file}: front matter needs "${k}"`)
  }
  if (d.title.length < 50 || d.title.length > 60) console.warn(`  ! ${file}: title is ${d.title.length} characters (aim for 50–60)`)
  if (d.description.length < 140 || d.description.length > 160) console.warn(`  ! ${file}: description is ${d.description.length} characters (aim for 140–160)`)
  const prefix = '../'
  const url = `${site}/${d.slug}/`
  const { html, toc, faqs } = render(body, { prefix })

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${site}/` },
          { '@type': 'ListItem', position: 2, name: 'Courses', item: `${site}/courses.html` },
          { '@type': 'ListItem', position: 3, name: plain(d.crumb), item: url },
        ],
      },
      {
        '@type': 'Service',
        '@id': `${url}#service`,
        name: plain(d.serviceName),
        serviceType: plain(d.serviceType),
        description: plain(d.description),
        url,
        provider: { '@type': 'EducationalOrganization', name: 'Tattva Gurukul', url: `${site}/` },
        areaServed: (d.areaServed || Object.keys(COUNTRIES)).map((c) => ({ '@type': 'Country', name: COUNTRIES[c] || c })),
        audience: { '@type': 'EducationalAudience', educationalRole: 'student', audienceType: plain(d.audience || 'Children in Grades 1–10') },
      },
      ...(faqs.length ? [{
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({ '@type': 'Question', name: plain(f.q), acceptedAnswer: { '@type': 'Answer', text: plain(f.a) } })),
      }] : []),
    ],
  }

  const related = (d.related || []).map((r) => {
    const [href, title, text] = r.split('|').map((s) => s.trim())
    return `<a class="band-card band-link" href="${href.replace(/^~\//, prefix)}"><h3>${inline(title, prefix)}</h3><p>${inline(text, prefix)}</p><span class="link-arrow" aria-hidden="true">Read more →</span></a>`
  })
  const book = `${prefix}book.html${d.subject ? `?subject=${d.subject}` : ''}`

  const out = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${d.title}</title>
<meta name="description" content="${attr(d.description)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#F4F3EC">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Tattva Gurukul">
<meta property="og:title" content="${attr(d.title)}">
<meta property="og:description" content="${attr(d.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site}/assets/img/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Tattva Gurukul: math, coding and AI. Live online classes for Grades 1–10.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${prefix}assets/brand/favicon-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="${prefix}assets/brand/favicon-192.png" sizes="192x192" type="image/png">
<link rel="icon" href="${prefix}favicon.ico" sizes="any">
<link rel="icon" href="${prefix}assets/brand/favicon-16.png" sizes="16x16" type="image/png">
<link rel="apple-touch-icon" href="${prefix}assets/brand/apple-touch-icon.png">
<link rel="manifest" href="${prefix}site.webmanifest">
<link rel="preload" href="${prefix}assets/fonts/jakarta-var-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${prefix}assets/fonts/fraunces-opsz24-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${prefix}${cssHref}">
<script>document.documentElement.classList.add('js')</script>
<script type="module" src="${prefix}js/main.js"></script>
<script type="application/ld+json">
${JSON.stringify(ld, null, 2)}
</script>
</head>
<body>
<!-- Generated by tools/build-pages.mjs from content/pages/${file}. Edit that file, not this one. -->
${relocate(header, prefix)}

<main id="main" data-page="landing">
  <section class="page-head">
    <div class="container">
      <nav class="breadcrumbs" aria-label="Breadcrumb"><ol><li><a href="${prefix}">Home</a></li><li><a href="${prefix}courses.html">Courses</a></li><li><span aria-current="page">${inline(d.crumb, prefix)}</span></li></ol></nav>
      ${d.eyebrow ? `<p class="eyebrow">${inline(d.eyebrow, prefix)}</p>` : ''}
      <h1>${inline(d.h1, prefix)}</h1>
      <p class="lead">${inline(d.lead, prefix)}</p>
      <div class="btn-row">
        <a class="btn btn-accent btn-lg" href="${book}">Book a free demo</a>
        <a class="link-arrow" href="#" data-wa="${attr(d.wa || '')}" rel="noopener">Ask on WhatsApp</a>
      </div>
${d.pills ? `      <ul class="pill-list" aria-label="At a glance">\n${d.pills.map((p) => `        <li>${inline(p, prefix)}</li>`).join('\n')}\n      </ul>\n` : ''}      <nav class="toc" aria-labelledby="toc-title">
        <p class="toc-title" id="toc-title">On this page</p>
        <ol>
${toc.map((t) => `          <li><a href="#${t.id}">${t.text}</a></li>`).join('\n')}
        </ol>
      </nav>
    </div>
  </section>

${html}

${related.length ? `<section class="section${toc.length % 2 ? ' section-alt' : ''}" aria-labelledby="related-title">
<div class="container">
<div class="section-head"><h2 id="related-title">${d.relatedTitle || 'You may also like'}</h2></div>
<div class="band-grid">
${related.join('\n')}
</div>
</div>
</section>
` : ''}
  <section class="cta-band" aria-labelledby="cta-title">
    <div class="container">
      <div class="cta-box">
        <h2 id="cta-title">${inline(d.ctaTitle || 'Start with a free demo class', prefix)}</h2>
        <p>${inline(d.ctaText || 'One live class of 45–60 minutes, free, at a time in your time zone. Afterwards we share what we noticed and suggest a plan.', prefix)}</p>
        <div class="btn-row">
          <a class="btn btn-accent btn-lg" href="${book}">Book a free demo</a>
        </div>
      </div>
    </div>
  </section>
</main>

${relocate(footer, prefix)}
</body>
</html>
`
  const dir = join(root, d.slug)
  if (!existsSync(dir)) mkdirSync(dir)
  writeFileSync(join(dir, 'index.html'), out)
  const words = plain(html).replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length
  return `${d.slug}/ (${words} words in the body, ${toc.length} sections, ${faqs.length} FAQs)`
}

const dir = join(root, 'content/pages')
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.md')) : []
for (const f of files) console.log('page: ' + page(f))
