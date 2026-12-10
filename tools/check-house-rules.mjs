#!/usr/bin/env node
/*
 * House rules in the copy visitors and Google see.
 *
 *   node tools/check-house-rules.mjs
 *
 * Fails (exit 1) on:
 *   · an em dash (—) in visible text, the <title>, the meta description or an alt / aria-label;
 *   · "Class 1–10" (or "Class 3", "Classes 1-10"…): the site says "Grades 1–10" (except the India grade
 *     comparison on the Indian-families page);
 *   · "Maths" on any page but the UK one (maths-tutor-uk/), apart from the UK page's name in links to it;
 *   · review or rating structured data (Review, AggregateRating), or a street address (PostalAddress):
 *     no reviews exist yet and the classes are online only.
 * The same text rules apply to the text values in js/content.js, which scripts put on the pages.
 * Things a script can't judge (honest claims, no founder photo) stay in CLAUDE.md and SEO-CHECKLIST.md.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SKIP = new Set(['.git', 'tools', 'audit', 'node_modules', 'content'])
const walk = (d) => readdirSync(join(root, d)).flatMap((f) => {
  const p = d ? `${d}/${f}` : f
  if (SKIP.has(f) || f.endsWith('.tmp.html')) return []
  return statSync(join(root, p)).isDirectory() ? walk(p) : [p]
})
const pages = walk('').filter((f) => f.endsWith('.html') && !/(^|\/)google[0-9a-f]+\.html$/.test(f))

const decode = (s) => s.replace(/&mdash;|&#8212;|&#x2014;/gi, '—').replace(/&ndash;/g, '–').replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, "'").replace(/&nbsp;/g, ' ')

/** What a visitor or a search result shows: body text, title, description, alt and aria-label values. */
function copyOf(html) {
  const parts = []
  parts.push((html.match(/<title>([\s\S]*?)<\/title>/) || [, ''])[1])
  for (const m of html.matchAll(/<meta\b[^>]*\b(?:name|property)="(?:description|og:title|og:description|twitter:title|twitter:description)"[^>]*>/g)) {
    parts.push((m[0].match(/\scontent="([^"]*)"/) || [, ''])[1])
  }
  let body = (html.match(/<body[^>]*>([\s\S]*)<\/body>/) || [, html])[1]
  body = body.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|template)\b[\s\S]*?<\/\1>/g, ' ')
  for (const m of body.matchAll(/\s(?:alt|aria-label|title|placeholder)="([^"]*)"/g)) parts.push(m[1])
  parts.push(body.replace(/<[^>]+>/g, ' '))
  return decode(parts.join('\n')).replace(/[ \t]+/g, ' ')
}

const RULES = [
  { name: 'em dash', re: /—/g, tip: 'use a colon, comma, full stop or brackets' },
  // "Class 5" / "Classes 1–10" / "class 1-10". Lowercase "class" + a number is usually "demo class 45–60 minutes"
  // or a step number, so only the 1–10 range counts there. The Indian-families page compares India's "Class"
  // with other countries' grades on purpose.
  { name: '"Class N"', re: /\bClass(?:es)? \d+|\bclass(?:es)? 1\s*[–-]\s*10\b/g, tip: 'write "Grades 1–10"',
    skip: (f) => f.startsWith('online-tutoring-for-indian-families-abroad/') },
  // The UK page's own name ("Maths tutor (UK)", "Maths tutor for UK families") is fine in links to it.
  { name: '"Maths" outside the UK page', re: /\bMaths\b(?! tutor (?:\(UK\)|for UK))/g, tip: '"Math" everywhere but maths-tutor-uk/',
    skip: (f) => f.startsWith('maths-tutor-uk/') },
]

const problems = []
const near = (text, i) => text.slice(Math.max(0, i - 40), i + 40).replace(/\s+/g, ' ').trim()
const scan = (where, text, file = '') => {
  for (const r of RULES) {
    if (r.skip && r.skip(file)) continue
    for (const m of text.matchAll(r.re)) problems.push(`${where}: ${r.name} (${r.tip}): "…${near(text, m.index)}…"`)
  }
}

for (const f of pages) {
  const html = readFileSync(join(root, f), 'utf8')
  scan(f, copyOf(html), f)
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    for (const t of ['Review', 'AggregateRating', 'PostalAddress']) {
      if (new RegExp(`"@type":\\s*"${t}"|"(?:review|aggregateRating|address)":`).test(m[1]) && m[1].includes(t)) {
        problems.push(`${f}: structured data has ${t} (no reviews yet; online only, no address)`)
      }
    }
  }
}

// Text values in js/content.js (scripts write some of them onto the pages).
const source = readFileSync(join(root, 'js/content.js'), 'utf8')
const { CONFIG } = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(source))
;(function walkValues(value, path) {
  if (typeof value === 'string') { if (!/^(https?:|mailto:|tel:)/.test(value)) scan(`js/content.js ${path}`, value) }
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) walkValues(v, path ? `${path}.${k}` : k)
})(CONFIG, '')

if (problems.length) {
  console.log(`✗  ${problems.length} house-rule problem(s):\n  ` + problems.join('\n  '))
  process.exitCode = 1
} else {
  console.log(`✓  house rules: no em dashes, no "Class N", "Maths" only on the UK page, no review or address data (${pages.length} pages + js/content.js)`)
}
