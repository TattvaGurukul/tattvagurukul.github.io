#!/usr/bin/env node
/*
 * Every <script type="application/ld+json"> on every page must parse as JSON and carry an @context and an
 * @type (directly or in each @graph item).
 *
 *   node tools/check-jsonld.mjs
 *
 * Exit code 1 if any block fails. (For Google's view of the data, use the Rich Results Test.)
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

let blocks = 0
const bad = []
for (const f of pages) {
  const html = readFileSync(join(root, f), 'utf8')
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    blocks++
    let j
    try { j = JSON.parse(m[1]) } catch (e) { bad.push(`${f}: does not parse: ${e.message}`); continue }
    if (!j['@context']) bad.push(`${f}: no @context`)
    const items = j['@graph'] || [j]
    items.forEach((x, i) => { if (!x['@type']) bad.push(`${f}: item ${i} has no @type`) })
  }
}
if (bad.length) {
  console.log(`✗  JSON-LD problems:\n  ${bad.join('\n  ')}`)
  process.exitCode = 1
} else {
  console.log(`✓  JSON-LD: ${blocks} block(s) on ${pages.length} pages all parse`)
}
