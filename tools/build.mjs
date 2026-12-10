#!/usr/bin/env node
/*
 * Build: run this after editing pages or js/content.js, before committing.
 *
 *   node tools/build.mjs
 *
 * 0. tools/minify-css.mjs: css/styles.css (edit this) → css/styles.min.css (pages load this; bump ?v= after changes).
 *    tools/build-pages.mjs: content/pages/*.md → the landing pages (<slug>/index.html).
 *    tools/build-learn.mjs: content/learn/*.md → the guides (learn/<slug>/), the hub (learn/) and learn/feed.xml.
 * 1. tools/apply-config.mjs: copies siteUrl, WhatsApp, links and settings from js/content.js into every page.
 *    tools/build-ld.mjs: the structured data (JSON-LD) of the hand-written pages (index, about, courses, ...).
 * 2. sitemap.xml: every indexable page (no `noindex`), each with <lastmod> from git: the date of the last
 *    commit that touched it, or today if it has uncommitted changes.
 * 3. robots.txt: allow the site, keep crawlers out of the sources (content/, tools/, *.md), point to the sitemap.
 *
 * A custom domain later is one change: set siteUrl in js/content.js, then run this. No packages needed (Node 18+).
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const run = (cmd, args) => execFileSync(cmd, args, { cwd: root, encoding: 'utf8' }).trim()

// 0. The stylesheet pages load (css/styles.min.css, from css/styles.css), then landing pages and guides.
process.stdout.write(run(process.execPath, ['--no-warnings', 'tools/minify-css.mjs']) + '\n')
process.stdout.write(run(process.execPath, ['--no-warnings', 'tools/build-pages.mjs']) + '\n')
process.stdout.write(run(process.execPath, ['--no-warnings', 'tools/build-learn.mjs']) + '\n')

// 1. Settings into the pages.
process.stdout.write(run(process.execPath, ['--no-warnings', 'tools/apply-config.mjs']) + '\n')
// Structured data of the hand-written pages, from the settings and the finished copy.
process.stdout.write(run(process.execPath, ['--no-warnings', 'tools/build-ld.mjs']) + '\n')

const source = readFileSync(join(root, 'js/content.js'), 'utf8')
const { CONFIG } = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(source))
const siteUrl = String(CONFIG.siteUrl || '').replace(/\/+$/, '')

// 2. Sitemap.
const SKIP = new Set(['.git', 'node_modules', 'tools', 'audit', 'content'])
// Search Console verification files (google<code>.html): served as they are, never in the sitemap.
const VERIFY = /^google[0-9a-f]+\.html$/
const pages = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => {
  const rel = dir ? `${dir}/${e.name}` : e.name
  if (e.isDirectory()) return SKIP.has(e.name) ? [] : pages(rel)
  return e.name.endsWith('.html') && !e.name.endsWith('.tmp.html') && !VERIFY.test(e.name) ? [rel] : []
})
const today = new Date().toISOString().slice(0, 10)
function lastmod(file) {
  try {
    if (run('git', ['status', '--porcelain', '--', file])) return today // changed since the last commit
    return run('git', ['log', '-1', '--format=%cs', '--', file]) || today
  } catch { return today }
}
const urlOf = (file) => `${siteUrl}/${file.replace(/(^|\/)index\.html$/, '$1')}`
const entries = pages('')
  .filter((f) => f !== '404.html')
  .filter((f) => !/<meta name="robots" content="[^"]*noindex/i.test(readFileSync(join(root, f), 'utf8')))
  // Home first, then top-level pages, then folders; alphabetical within each.
  .sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.split('/').length - b.split('/').length || a.localeCompare(b)))
  .map((f) => `  <url><loc>${urlOf(f)}</loc><lastmod>${lastmod(f)}</lastmod></url>`)
writeFileSync(join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`)
console.log(`sitemap.xml: ${entries.length} pages`)

// 3. robots.txt
writeFileSync(join(root, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /content/
Disallow: /tools/
Disallow: /*.md$

Sitemap: ${siteUrl}/sitemap.xml
`)
console.log('robots.txt written')
