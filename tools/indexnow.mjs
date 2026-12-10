#!/usr/bin/env node
/*
 * Tells IndexNow search engines (Bing, Yandex, Seznam, Naver…) which pages changed, so they recrawl sooner.
 * Google does not use IndexNow; for Google, the sitemap in Search Console does this job.
 *
 *   node tools/indexnow.mjs              pages changed in the last commit (run after a push has deployed)
 *   node tools/indexnow.mjs --since=<commit>   pages changed since that commit (tools/publish.mjs uses this)
 *   node tools/indexnow.mjs --all        every page in sitemap.xml (once, after first setting it up)
 *   node tools/indexnow.mjs --dry-run    show what would be sent, send nothing
 *
 * Needs indexNowKey in js/content.js, and the file <key>.txt (containing the key) live at the site root.
 * Only public page addresses are sent. No packages needed (Node 18+).
 */
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'js/content.js'), 'utf8')
const { CONFIG } = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(source))
const site = String(CONFIG.siteUrl || '').replace(/\/+$/, '')
const key = String(CONFIG.indexNowKey || '').trim()
const args = new Set(process.argv.slice(2))
const since = (process.argv.find((a) => a.startsWith('--since=')) || '').slice(8) || 'HEAD~1'

if (!key) { console.log('No indexNowKey in js/content.js: nothing sent.'); process.exit(0) }
try { if (readFileSync(join(root, `${key}.txt`), 'utf8').trim() !== key) throw 0 } catch {
  console.error(`${key}.txt is missing or does not contain the key.`); process.exit(1)
}

const all = [...readFileSync(join(root, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
let urls = all
if (!args.has('--all')) {
  // Files changed in the last commit (or since --since) → their page addresses, if they are in the sitemap.
  const files = execFileSync('git', ['diff', '--name-only', since, 'HEAD'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)
  const toUrl = (f) => `${site}/${f.replace(/(^|\/)index\.html$/, '$1')}`
  const changed = new Set(files.filter((f) => f.endsWith('.html')).map(toUrl))
  urls = all.filter((u) => changed.has(u))
}
if (!urls.length) { console.log('No changed pages to send.'); process.exit(0) }

const body = { host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList: urls }
console.log(`${args.has('--dry-run') ? 'Would send' : 'Sending'} ${urls.length} page(s):\n  ${urls.join('\n  ')}`)
if (args.has('--dry-run')) process.exit(0)

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(body),
})
// 200 = accepted, 202 = accepted (key check pending). 403 = key not found at keyLocation yet: deploy first.
console.log(`IndexNow answered ${res.status} ${res.statusText}`)
process.exitCode = res.ok ? 0 : 1
