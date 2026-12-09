#!/usr/bin/env node
/*
 * Checks that each page's primary keyword (KEYWORDS.md) sits where it should: <title>, H1, the first
 * 100 words of the main content, at least one H2 and the meta description (and the URL for new pages).
 *
 *   node tools/check-keywords.mjs
 *
 * Each keyword lists natural variants ("&" counts as "and"); a match on any variant counts.
 * It also warns when a variant appears unusually often, which would read as stuffing.
 */
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

// file → { kw: [variants], url: true if the URL must contain the keyword (new pages only) }
export const KEYWORDS = {
  'index.html': { kw: ['math, coding and ai classes for kids', 'math, coding and ai classes'] },
  'courses.html': { kw: ['math, coding and ai courses for kids', 'math, coding and ai courses'] },
  'fees.html': { kw: ['online tutoring fees'] },
  'about.html': { kw: ['tattva gurukul'], h2: ['founder of tattva gurukul', 'tattva gurukul'] },
  'book.html': { kw: ['free online demo class'] },
  'online-math-tutor/index.html': { kw: ['online math tutor'], url: 'online-math-tutor' },
  'maths-tutor-uk/index.html': { kw: ['online maths tutor', 'maths tutor'], url: 'maths-tutor-uk' },
  'ib-math-tutor/index.html': { kw: ['ib math tutor'], url: 'ib-math-tutor' },
  'coding-classes-for-kids/index.html': { kw: ['coding classes for kids'], url: 'coding-classes-for-kids' },
  'ai-classes-for-kids/index.html': { kw: ['ai classes for kids'], url: 'ai-classes-for-kids' },
  'online-tutoring-for-indian-families-abroad/index.html': { kw: ['online tutoring for indian families abroad', 'indian families abroad'], url: 'online-tutoring-for-indian-families-abroad' },
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|’/g, "'").replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"')
const norm = (s) => decode(s).replace(/<[^>]+>/g, ' ').toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ').trim()
const has = (text, variants) => variants.some((v) => norm(text).includes(v))

let failures = 0
for (const [file, spec] of Object.entries(KEYWORDS)) {
  const path = join(root, file)
  if (!existsSync(path)) { console.log(`-  ${file}: not built yet`); continue }
  const html = readFileSync(path, 'utf8')
  const title = (html.match(/<title>([\s\S]*?)<\/title>/) || [, ''])[1]
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1]
  const h1 = (html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/) || [, ''])[1]
  const h2s = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => m[1])
  let main = (html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/) || [, ''])[1]
  main = main.replace(/<(script|style|svg|nav)\b[\s\S]*?<\/\1>/g, ' ')
  const first100 = norm(main).split(' ').slice(0, 100).join(' ')
  const checks = {
    title: has(title, spec.kw), h1: has(h1, spec.kw), first100: has(first100, spec.kw),
    h2: h2s.some((h) => has(h, spec.h2 || spec.kw)), description: has(desc, spec.kw),
  }
  if (spec.url) checks.url = file.startsWith(spec.url + '/')
  const missing = Object.entries(checks).filter(([, ok]) => !ok).map(([k]) => k)
  // Density: count the main variant in the visible main text.
  const text = norm(main), count = text.split(spec.kw[0]).length - 1, words = text.split(' ').length
  const per1000 = (count / words) * 1000
  const dense = per1000 > 12 ? `  ⚠ "${spec.kw[0]}" ${count}× in ${words} words: reads as repetition` : ''
  if (missing.length) failures++
  console.log(`${missing.length ? '✗' : '✓'}  ${file.padEnd(54)} ${missing.length ? 'missing in: ' + missing.join(', ') : 'title, H1, first 100 words, H2, description' + (spec.url ? ', URL' : '')}  (${count}× / ${words} words)${dense}`)
}
process.exitCode = failures ? 1 : 0
