#!/usr/bin/env node
/*
 * Checks that the original pages (home, courses, fees, about, book, privacy, 404, story) don't link to the
 * pages added for search (the landing pages and /learn/). Those are found through sitemap.xml and Search
 * Console only, and visitors of the original pages see the site as it was.
 *
 *   node tools/check-original-links.mjs
 *
 * Looks at every href, src and action in the HTML, and at URLs in the structured data. Exit code 1 if any
 * link is found.
 */
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const ORIGINAL = ['index.html', 'courses.html', 'fees.html', 'about.html', 'book.html', 'privacy.html', '404.html', 'story.html']
const NEW = ['learn', 'online-math-tutor', 'maths-tutor-uk', 'ib-math-tutor', 'coding-classes-for-kids', 'ai-classes-for-kids',
  'online-tutoring-for-indian-families-abroad']
const isNew = (path) => NEW.some((d) => path === `/${d}` || path.startsWith(`/${d}/`))

const source = readFileSync(join(root, 'js/content.js'), 'utf8')
const { CONFIG } = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(source))
const site = new URL(String(CONFIG.siteUrl || 'https://example.invalid').replace(/\/*$/, '/'))

let found = 0
for (const file of ORIGINAL) {
  let html
  try { html = readFileSync(join(root, file), 'utf8') } catch { continue }
  const base = new URL(file, site)
  const targets = [
    ...[...html.matchAll(/\s(?:href|src|action)="([^"]*)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/"(https?:\/\/[^"]+)"/g)].map((m) => m[1]), // URLs in JSON-LD
  ]
  for (const t of targets) {
    if (/^(#|mailto:|tel:|data:|javascript:)/.test(t)) continue
    let u
    try { u = new URL(t, base) } catch { continue }
    if (u.host !== site.host) continue
    const path = u.pathname.slice(site.pathname.length - 1) // path relative to the site root, starting with "/"
    if (isNew(path)) { console.log(`✗  ${file} → ${t}`); found++ }
  }
}
console.log(found ? `${found} link(s) from original pages to new pages` : `✓  no original page links to a landing page or /learn/ (${ORIGINAL.length} pages checked)`)
process.exitCode = found ? 1 : 0
