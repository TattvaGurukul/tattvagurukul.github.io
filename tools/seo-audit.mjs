#!/usr/bin/env node
/*
 * SEO audit of the static HTML (what a crawler gets before any JavaScript runs).
 *
 *   node tools/seo-audit.mjs                 → prints a JSON report
 *   node tools/seo-audit.mjs --rendered dir  → also compares with rendered DOM dumps in dir/<page>.html
 *
 * No packages needed (Node 18+). Used for SEO-AUDIT.md and again for the before/after report.
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, dirname, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const renderedDir = args.includes('--rendered') ? args[args.indexOf('--rendered') + 1] : null

const SKIP_DIRS = new Set(['.git', 'tools', 'audit', 'node_modules', 'content'])
const walk = (d) => readdirSync(join(root, d)).flatMap((f) => {
  const p = d ? `${d}/${f}` : f
  if (SKIP_DIRS.has(f) || f.endsWith('.tmp.html')) return []
  return statSync(join(root, p)).isDirectory() ? walk(p) : [p]
})
const files = walk('')
// Search Console verification files (google<code>.html) are not pages.
const pages = files.filter((f) => f.endsWith('.html') && !/(^|\/)google[0-9a-f]+\.html$/.test(f))

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`)); return m ? decode(m[1]) : null }
const meta = (html, key, val) => {
  for (const m of html.matchAll(/<meta\b[^>]*>/g)) if (attr(m[0], key) === val) return attr(m[0], 'content')
  return null
}

/** Visible text: drops head, scripts, styles, SVG, and elements marked hidden (one level of nesting is enough here). */
function visibleText(html, { dropHidden = true } = {}) {
  let body = (html.match(/<body[^>]*>([\s\S]*)<\/body>/) || [, html])[1]
  body = body.replace(/<(script|style|svg|template|noscript)\b[\s\S]*?<\/\1>/g, ' ')
  if (dropHidden) {
    // Remove elements carrying the hidden attribute, innermost first, repeated until stable.
    let prev
    do {
      prev = body
      // hidden, hidden="" or hidden="hidden" (rendered DOM dumps write hidden="")
      body = body.replace(/<([a-z0-9]+)\b[^>]*\shidden(?:="[^"]*")?(?=[\s>])[^>]*>(?:(?!<\1\b)[\s\S])*?<\/\1>/g, ' ')
    } while (body !== prev)
    body = body.replace(/<[^>]*class="[^"]*\bvisually-hidden\b[^"]*"[^>]*>[^<]*<\/[a-z]+>/g, ' ')
  }
  return decode(body.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
}
const words = (t) => (t.match(/[\p{L}\p{N}][\p{L}\p{N}'’–-]*/gu) || []).length

const pageUrl = (f) => '/' + f.replace(/(^|\/)index\.html$/, '$1')
const report = { generated: new Date().toISOString(), pages: [] }
const inbound = Object.fromEntries(pages.map((p) => [p, new Set()]))

for (const f of pages) {
  const html = readFileSync(join(root, f), 'utf8')
  const headings = [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)].map((m) => ({ level: +m[1], text: decode(m[2].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim() }))
  const skips = []
  for (let i = 1; i < headings.length; i++) if (headings[i].level > headings[i - 1].level + 1) skips.push(`h${headings[i - 1].level} → h${headings[i].level} ("${headings[i].text}")`)
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => ({ src: attr(m[0], 'src') || attr(m[0], 'data-cfg-src'), alt: attr(m[0], 'alt'), width: attr(m[0], 'width'), height: attr(m[0], 'height'), loading: attr(m[0], 'loading'), fetchpriority: attr(m[0], 'fetchpriority'), hidden: /\shidden(?=[\s>])/.test(m[0]) }))
  const links = [...html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({ href: attr(m[0].match(/<a\b[^>]*>/)[0], 'href'), text: decode(m[1].replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim(), aria: attr(m[0].match(/<a\b[^>]*>/)[0], 'aria-label') }))
  const internal = []
  for (const l of links) {
    if (!l.href || /^(https?:|mailto:|tel:|#)/.test(l.href)) continue
    const clean = l.href.split('#')[0].split('?')[0]
    let target = clean.startsWith('/') ? clean.slice(1) : posix.join(posix.dirname(f), clean)
    if (target === '' || target === '.' || target.endsWith('/')) target = (target === '.' ? '' : target) + 'index.html'
    target = target.replace(/^\.\//, '')
    internal.push(target)
    if (inbound[target] && target !== f) inbound[target].add(f)
  }
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => {
    try { const j = JSON.parse(m[1]); return { ok: true, types: [].concat(j['@graph'] || j).map((x) => x['@type']) } } catch (e) { return { ok: false, error: e.message } }
  })
  const staticText = visibleText(html)
  const allText = visibleText(html, { dropHidden: false })
  const entry = {
    file: f, url: pageUrl(f),
    lang: (html.match(/<html[^>]*\slang="([^"]+)"/) || [])[1] || null,
    title: decode((html.match(/<title>([\s\S]*?)<\/title>/) || [, ''])[1]),
    description: meta(html, 'name', 'description'),
    robots: meta(html, 'name', 'robots'),
    canonical: (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1] || null,
    refresh: (html.match(/<meta http-equiv="refresh" content="([^"]+)"/) || [])[1] || null,
    og: Object.fromEntries(['og:title', 'og:description', 'og:url', 'og:type', 'og:image', 'og:site_name', 'og:image:width', 'og:image:height'].map((k) => [k, meta(html, 'property', k)])),
    twitter: Object.fromEntries(['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image'].map((k) => [k, meta(html, 'name', k)])),
    themeColor: meta(html, 'name', 'theme-color'),
    viewport: meta(html, 'name', 'viewport'),
    charset: /<meta charset="utf-8">/i.test(html),
    icons: [...html.matchAll(/<link rel="(icon|apple-touch-icon|manifest)"[^>]*>/g)].map((m) => `${m[1]} ${attr(m[0], 'href')} ${attr(m[0], 'sizes') || ''}`.trim()),
    preloads: [...html.matchAll(/<link rel="preload"[^>]*>/g)].map((m) => attr(m[0], 'href')),
    h1: headings.filter((h) => h.level === 1).map((h) => h.text),
    headings, headingSkips: skips,
    words: words(staticText), wordsIncludingHidden: words(allText),
    hiddenUntilJs: [...html.matchAll(/<([a-z]+)\b([^>]*\sdata-(?:cfg-needs|reviews|projects|currency|format|fees-from)[^>]*)>/g)].filter((m) => /\shidden(?=[\s>])/.test(m[0])).map((m) => m[0].slice(0, 140)),
    images: imgs,
    imagesMissingAlt: imgs.filter((i) => i.alt === null).length,
    links: { total: links.length, internal: internal.length, external: links.filter((l) => /^https?:/.test(l.href || '')).length,
      vague: links.filter((l) => /^(click here|here|read more|more|link)$/i.test(l.text) && !l.aria).map((l) => l.text) },
    jsonld: ld,
  }
  if (renderedDir && existsSync(join(renderedDir, f.replace(/\//g, '__')))) {
    const rendered = readFileSync(join(renderedDir, f.replace(/\//g, '__')), 'utf8')
    const rText = visibleText(rendered)
    const sSet = new Set(staticText.toLowerCase().split(' ')), rWords = rText.split(' ')
    entry.rendered = {
      words: words(rText), title: decode((rendered.match(/<title>([\s\S]*?)<\/title>/) || [, ''])[1]),
      onlyAfterJs: [...new Set(rWords.filter((w) => w.length > 3 && !sSet.has(w.toLowerCase())))].slice(0, 60),
      headingsRendered: [...rendered.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)].length,
    }
  }
  report.pages.push(entry)
}
for (const p of report.pages) p.inboundFrom = [...inbound[p.file]].sort()

// Duplicates
const dup = (key) => Object.entries(report.pages.reduce((a, p) => { if (p[key]) (a[p[key]] ||= []).push(p.file); return a }, {})).filter(([, v]) => v.length > 1)
report.duplicateTitles = dup('title')
report.duplicateDescriptions = dup('description')

// Images on disk
const dims = (buf, ext) => {
  if (ext === 'png') return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }
  if (ext === 'webp') {
    const t = buf.toString('latin1', 12, 16)
    if (t === 'VP8X') return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) }
    if (t === 'VP8 ') return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff }
    if (t === 'VP8L') { const b = buf.readUInt32LE(21); return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 } }
  }
  if (ext === 'ico') return { w: buf[6] || 256, h: buf[7] || 256, count: buf.readUInt16LE(4) }
  return {}
}
report.imageFiles = files.filter((f) => /\.(png|webp|jpe?g|avif|ico|svg)$/i.test(f)).map((f) => {
  const buf = readFileSync(join(root, f)), ext = f.split('.').pop().toLowerCase()
  const used = pages.filter((p) => readFileSync(join(root, p), 'utf8').includes(f.replace(/^.*?assets\//, 'assets/'))).length
  return { file: f, kb: +(buf.length / 1024).toFixed(1), ...dims(buf, ext), referencedByPages: used }
})
report.fontFiles = files.filter((f) => f.endsWith('.woff2')).map((f) => ({ file: f, kb: +(statSync(join(root, f)).size / 1024).toFixed(1) }))
report.otherFiles = Object.fromEntries(['robots.txt', 'sitemap.xml', 'site.webmanifest', 'manifest.webmanifest', 'favicon.ico'].map((f) => [f, existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8').slice(0, 2000) : null]))
report.otherFiles['favicon.ico'] = report.otherFiles['favicon.ico'] ? 'present' : null

console.log(JSON.stringify(report, null, 2))
