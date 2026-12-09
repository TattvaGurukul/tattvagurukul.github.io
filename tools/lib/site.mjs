/*
 * Shared pieces for the generated pages (tools/build-pages.mjs and tools/build-learn.mjs):
 * the site settings, the <head>, and the header and footer copied from about.html.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const source = readFileSync(join(root, 'js/content.js'), 'utf8')
export const { CONFIG } = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(source))
export const site = String(CONFIG.siteUrl || '').replace(/\/+$/, '')

export const COUNTRIES = { US: 'United States', GB: 'United Kingdom', CA: 'Canada', AE: 'United Arab Emirates', AU: 'Australia', IN: 'India' }
export const attr = (s) => String(s).replace(/&(?![a-z]+;|#\d+;)/g, '&amp;').replace(/"/g, '&quot;')
export const plain = (s) => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&')
export const words = (html) => plain(html.replace(/<(svg|pre)\b[\s\S]*?<\/\1>/g, ' ')).split(/\s+/).filter(Boolean).length
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// ---------- Header and footer of the generated pages ----------
// The landing pages and guides have their own header and footer (with "Guides" and the "Classes" column),
// kept in tools/lib/chrome-header.html and chrome-footer.html, written with links relative to the site root.
// The original pages (index, about, ...) don't link to the generated pages; those are found via the sitemap.
const about = readFileSync(join(root, 'about.html'), 'utf8')
export const cssHref = about.match(/<link rel="stylesheet" href="([^"]+)">/)[1]
const header = readFileSync(join(root, 'tools/lib/chrome-header.html'), 'utf8').trim()
const footer = readFileSync(join(root, 'tools/lib/chrome-footer.html'), 'utf8').trimEnd()

/** Makes the root-relative links of the header and footer work from a page in a sub-folder (prefix "../", "../../"). */
export function relocate(html, prefix) {
  return html
    .replace(/\saria-current="page"/g, '')
    .replace(/\s(href|src|srcset)="([^"]*)"/g, (m, a, v) => {
      if (/^(https?:|#|\/|mailto:|tel:|data:)/.test(v)) return m
      return ` ${a}="${v === './' ? prefix : prefix + v}"`
    })
}

/** Header with the current section marked (e.g. 'learn/' for the guides). */
// state "page" marks the current page; "true" marks the section the page belongs to (a guide under Guides).
export function chromeHeader(prefix, current, state = 'page') {
  let h = relocate(header, prefix)
  if (current) h = h.replace(`<a href="${prefix}${current}">`, `<a href="${prefix}${current}" aria-current="${state}">`)
  return h
}
export const chromeFooter = (prefix) => relocate(footer, prefix)

export function head({ title, description, url, prefix, ogType = 'website', ld, extra = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${attr(description)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#F4F3EC">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="Tattva Gurukul">
<meta property="og:title" content="${attr(title)}">
<meta property="og:description" content="${attr(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site}/assets/img/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Tattva Gurukul: math, coding and AI. Live online classes for Grades 1–10.">
<meta name="twitter:card" content="summary_large_image">
${extra}<link rel="icon" href="${prefix}assets/brand/favicon-32.png" sizes="32x32" type="image/png">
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
</head>`
}

export function cta(prefix, { title = 'Start with a free demo class', text = 'One live class of 45–60 minutes, free, at a time in your time zone. Afterwards we share what we noticed and suggest a plan.', book = 'book.html' } = {}) {
  return `  <section class="cta-band" aria-labelledby="cta-title">
    <div class="container">
      <div class="cta-box">
        <h2 id="cta-title">${title}</h2>
        <p>${text}</p>
        <div class="btn-row">
          <a class="btn btn-accent btn-lg" href="${prefix}${book}">Book a free demo</a>
        </div>
      </div>
    </div>
  </section>`
}

export const toc = (items) => `      <nav class="toc" aria-labelledby="toc-title">
        <p class="toc-title" id="toc-title">On this page</p>
        <ol>
${items.map((t) => `          <li><a href="#${t.id}">${t.text}</a></li>`).join('\n')}
        </ol>
      </nav>`

export function write(rel, html) {
  mkdirSync(dirname(join(root, rel)), { recursive: true })
  writeFileSync(join(root, rel), html)
}

export const breadcrumbLd = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name: plain(name), item })),
})
export const faqLd = (faqs) => (faqs.length ? [{
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: plain(f.q), acceptedAnswer: { '@type': 'Answer', text: plain(f.a) } })),
}] : [])
