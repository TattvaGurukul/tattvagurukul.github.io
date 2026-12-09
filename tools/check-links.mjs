#!/usr/bin/env node
// Checks every local href, src and srcset in the pages, CSS url()s, JS imports and #anchors.
//   node tools/check-links.mjs .
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join, dirname, posix } from 'node:path'
const root = process.argv[2]
const walk = (d) => readdirSync(join(root, d)).flatMap((f) => { const p = d ? d + '/' + f : f; if (f === '.git' || f === 'tools' || f === 'audit' || f === 'node_modules' || f === 'content') return []; return statSync(join(root, p)).isDirectory() ? walk(p) : [p] })
const files = walk('')
const bad = [], abs = []
const check = (from, url) => {
  if (!url || /^(https?:|mailto:|tel:|data:|#|javascript:)/.test(url)) return
  const clean = url.split('#')[0].split('?')[0]; if (!clean) return
  if (clean.startsWith('/')) abs.push(from + ' -> ' + url)
  let p = clean.startsWith('/') ? clean.slice(1) : posix.join(posix.dirname(from), clean)
  if (p === '' || p.endsWith('/')) p += 'index.html'
  if (!existsSync(join(root, p))) bad.push(from + ' -> ' + url)
}
const ids = {}
for (const f of files) {
  if (f.endsWith('.html')) {
    const t = readFileSync(join(root, f), 'utf8')
    for (const m of t.matchAll(/\s(?:href|src)="([^"]*)"/g)) check(f, m[1])
    for (const m of t.matchAll(/\ssrcset="([^"]*)"/g)) for (const part of m[1].split(',')) check(f, part.trim().split(/\s+/)[0])
    ids[f] = new Set([...t.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))
  }
  if (f.endsWith('.css')) for (const m of readFileSync(join(root, f), 'utf8').matchAll(/url\(["']?([^"')]+)["']?\)/g)) check(f, m[1])
  if (f.endsWith('.js')) for (const m of readFileSync(join(root, f), 'utf8').matchAll(/(?:import|from)\s*\(?\s*['"](\.[^'"]+)['"]/g)) check(f, m[1])
}
// anchors to other pages
for (const f of files.filter((f) => f.endsWith('.html'))) {
  const t = readFileSync(join(root, f), 'utf8')
  for (const m of t.matchAll(/\shref="([a-z0-9-]*\.html)?(?:\?[^"#]*)?#([^"]+)"/g)) { const page = m[1] || f; if (ids[page] && !ids[page].has(m[2])) bad.push(f + ' -> #' + m[2] + ' missing in ' + page) }
}
console.log('BROKEN:', bad.length ? '\n' + bad.join('\n') : 'none')
console.log('ROOT-ABSOLUTE paths:', abs.length ? [...new Set(abs.map((a) => a.split(' ->')[0]))].join(', ') + ' (' + abs.length + ')' : 'none')
