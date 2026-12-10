#!/usr/bin/env node
/*
 * Publish: the one command to run after ANY change to the website.
 *
 *   node tools/publish.mjs -m "What changed, in one line"
 *   node tools/publish.mjs --check            steps a–d only: build and check, commit nothing
 *
 * In order, stopping at the first failure:
 *   a. build          node tools/build.mjs (pages, guides, JSON-LD, CSS, sitemap with git dates, robots.txt)
 *   b. checks         links, keywords, house rules (em dashes, "Class N", Math/Maths, review/address data),
 *                     no visible TODO, JSON-LD parses
 *   c. minimal site   no original page links to a landing page or /learn/
 *   d. keep files     the Google verification file and the IndexNow key file exist, unchanged
 *   e. git            add everything, commit with the message, push to main
 *   f. live           wait for the GitHub Pages deploy, then fetch each changed file live (no cache) and
 *                     compare it with what was pushed
 *   g. IndexNow       tell Bing and others about the changed pages (node tools/indexnow.mjs)
 *   h. Search Console list the pages that are new or changed a lot, to request indexing by hand
 *
 * Needs git, Node 18+ and, to follow the deploy, the GitHub CLI (gh). Without gh it waits on the live files only.
 */
import { readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const argv = process.argv.slice(2)
const checkOnly = argv.includes('--check')
const msgAt = argv.findIndex((a) => a === '-m' || a === '--message')
let message = msgAt >= 0 ? argv[msgAt + 1] : ''

// Files that must never change: Search Console verification and the IndexNow key (sha256 of their bytes).
const KEEP = {
  'google6d2778c4c1cccd5b.html': '6afa9fa2d44cc400013007889361e3e5bd053a4f3e10ce18253234c89facb310',
  'c5ca6de48e9d11c18b3dc1e32beaf26a.txt': '71e8166e06bca21fe4197fece1bc5eb6ced16b4fddcef06d7cc3df6f0fe96a7b',
}
const GSC_PER_DAY = 10
// A page counts as a MAJOR change (worth "Request indexing") when its title, H1 or description changed, or at
// least this many of its words did (or this share of them).
const MAJOR_WORDS = 80, MAJOR_SHARE = 0.1
const DEPLOY_TIMEOUT = 10 * 60e3, LIVE_TIMEOUT = 6 * 60e3

const source = readFileSync(join(root, 'js/content.js'), 'utf8')
const { CONFIG } = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(source))
const site = String(CONFIG.siteUrl || '').replace(/\/+$/, '')

// ---------------------------------------------------------------------------------------------- helpers
const summary = []
const step = (id, title) => console.log(`\n━━ ${id}. ${title} ${'━'.repeat(Math.max(3, 70 - title.length))}`)
function fail(what) {
  console.log(`\n✗ STOPPED: ${what}`)
  printSummary(false)
  process.exit(1)
}
function printSummary(ok, last = '✓ Published and live.') {
  console.log(`\n━━ SUMMARY ${'━'.repeat(64)}`)
  for (const s of summary) console.log(`  ${s}`)
  console.log(ok ? `  ${last}` : '  ✗ Not finished: see the step marked STOPPED above.')
}
function sh(cmd, args, { quiet = false, allowFail = false } = {}) {
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  if (r.error) { if (allowFail) return { ok: false, out: String(r.error.message) }; fail(`${cmd} could not run: ${r.error.message}`) }
  const out = `${r.stdout || ''}${r.stderr || ''}`.trimEnd()
  if (!quiet && out) console.log(out.replace(/^/gm, '   '))
  return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() }
}
const git = (...args) => sh('git', args, { quiet: true }).out
const node = (script, ...args) => sh(process.execPath, ['--no-warnings', script, ...args])
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const urlOf = (file) => `${site}/${file.replace(/(^|\/)index\.html$/, '$1')}`

// --------------------------------------------------------------------------- 0. start from origin/main
sh('git', ['fetch', '--quiet', 'origin', 'main'], { quiet: true })
const branch = git('rev-parse', '--abbrev-ref', 'HEAD')
if (branch !== 'main') fail(`on branch "${branch}"; publishing goes from main`)
if (+git('rev-list', '--count', 'HEAD..origin/main') > 0) fail('origin/main has commits this copy lacks: run "git pull --rebase" first')
const base = git('rev-parse', 'origin/main')

// ------------------------------------------------------------------------------------------- a. build
step('a', 'Build')
if (!node('tools/build.mjs').ok) fail('the build failed')
summary.push('a. build: pages, guides, JSON-LD, CSS, sitemap and robots.txt rebuilt')

// ------------------------------------------------------------------------------------------ b. checks
step('b', 'Checks')
const links = node('tools/check-links.mjs', '.')
if (!links.ok || !/BROKEN: none/.test(links.out)) fail('broken links (see above)')
if (!node('tools/check-keywords.mjs').ok) fail('a primary keyword is missing from a page (see ✗ above)')
if (!node('tools/check-house-rules.mjs').ok) fail('house rules (see above)')
if (!node('tools/check-todo.mjs').ok) fail('a visible "TODO"')
if (!node('tools/check-jsonld.mjs').ok) fail('structured data (JSON-LD) does not parse')
summary.push('b. checks: no broken links, keywords in place, house rules kept, no TODO, JSON-LD parses')

// ---------------------------------------------------------------------------------- c. minimal site
step('c', 'Original pages stay minimal')
if (!node('tools/check-original-links.mjs').ok) fail('an original page links to a landing page or /learn/')
summary.push('c. original pages: no links to landing pages or /learn/')

// ------------------------------------------------------------------------------------ d. keep files
step('d', 'Verification and IndexNow key files')
for (const [file, hash] of Object.entries(KEEP)) {
  if (!existsSync(join(root, file))) fail(`${file} is missing: restore it with "git checkout -- ${file}"`)
  const now = createHash('sha256').update(readFileSync(join(root, file))).digest('hex')
  if (now !== hash) fail(`${file} has changed: restore it with "git checkout -- ${file}"`)
  if (!git('ls-files', file)) fail(`${file} is not tracked by git`)
  console.log(`   ✓  ${file} present and unchanged`)
}
summary.push('d. Google verification and IndexNow key files: present, unchanged')

if (checkOnly) {
  printSummary(true, '✓ All checks pass. (--check: nothing committed or pushed)')
  process.exit(0)
}

// ------------------------------------------------------------------------------------------ e. git
step('e', 'Commit and push')
sh('git', ['add', '-A'], { quiet: true })
const staged = git('diff', '--cached', '--name-only')
if (staged) {
  if (!message) {
    const list = staged.split('\n')
    message = `Site update: ${list.slice(0, 4).join(', ')}${list.length > 4 ? ` and ${list.length - 4} more` : ''}`
  }
  if (!sh('git', ['commit', '--quiet', '-m', message], { quiet: true }).ok) fail('git commit failed')
  console.log(`   committed ${git('rev-parse', '--short', 'HEAD')}: ${message.split('\n')[0]}`)
} else console.log('   nothing new to commit')
const head = git('rev-parse', 'HEAD')
if (head === base) {
  console.log('   HEAD is already on origin/main: nothing to publish.')
  summary.push('e. git: nothing to publish (no changes)')
  printSummary(true, '✓ Nothing changed, nothing to publish.')
  process.exit(0)
}
const pushed = sh('git', ['push', '--quiet', 'origin', 'main'], { quiet: true })
if (!pushed.ok) fail(`git push failed:\n${pushed.err}`)
console.log(`   pushed ${base.slice(0, 7)}..${head.slice(0, 7)} to origin/main`)
const changes = git('diff', '--name-status', '--no-renames', base, head).split('\n').filter(Boolean)
  .map((l) => { const [status, file] = l.split('\t'); return { status, file } })
console.log(`   ${changes.length} file(s) changed:\n` + changes.map((c) => `     ${c.status} ${c.file}`).join('\n'))
summary.push(`e. git: ${head.slice(0, 7)} pushed to main (${changes.length} file(s) changed)`)

// ------------------------------------------------------------------------------------------ f. live
step('f', 'Deploy and live check')
const t0 = Date.now()
const gh = sh('gh', ['--version'], { quiet: true, allowFail: true }).ok
if (gh) {
  console.log('   waiting for the GitHub Pages deploy of this commit…')
  let run
  for (;;) {
    const r = sh('gh', ['run', 'list', '--workflow', 'pages-build-deployment', '--branch', 'main', '-L', '15',
      '--json', 'headSha,status,conclusion,databaseId'], { quiet: true, allowFail: true })
    try { run = JSON.parse(r.out || '[]').find((x) => x.headSha === head) } catch { run = undefined }
    if (run && run.status === 'completed') break
    if (Date.now() - t0 > DEPLOY_TIMEOUT) fail(`no finished deploy for ${head.slice(0, 7)} after ${DEPLOY_TIMEOUT / 60e3} minutes`)
    await sleep(10e3)
  }
  if (run.conclusion !== 'success') fail(`the GitHub Pages deploy ended "${run.conclusion}" (gh run view ${run.databaseId})`)
  console.log(`   ✓  deploy finished: ${run.conclusion} (run ${run.databaseId}, ${Math.round((Date.now() - t0) / 1000)} s)`)
} else console.log('   gh not found: skipping the deploy status, checking the live files directly')

// Every changed file a visitor or crawler loads, compared byte for byte with the pushed version.
const served = changes.filter((c) => c.status !== 'D' && /\.(html|xml|txt|css|js|webmanifest)$/.test(c.file)
  && !/^(content|tools|audit)\//.test(c.file))
const pending = new Map(served.map((c) => [c.file, sh('git', ['show', `${head}:${c.file}`], { quiet: true }).out]))
const t1 = Date.now()
while (pending.size) {
  for (const [file, want] of pending) {
    try {
      const res = await fetch(`${urlOf(file)}?nocache=${Date.now()}`, { headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } })
      if (res.ok && (await res.text()).trim() === want) { console.log(`   ✓  live: ${urlOf(file)}`); pending.delete(file) }
    } catch { /* network hiccup: try again */ }
  }
  if (!pending.size) break
  if (Date.now() - t1 > LIVE_TIMEOUT) fail(`still not live after ${LIVE_TIMEOUT / 60e3} minutes:\n  ${[...pending.keys()].map(urlOf).join('\n  ')}`)
  await sleep(10e3)
}
const deleted = changes.filter((c) => c.status === 'D').length
summary.push(`f. live: ${served.length} changed file(s) confirmed live, matching the pushed commit${deleted ? ` (${deleted} deleted)` : ''}`)

// -------------------------------------------------------------------------------------- g. IndexNow
step('g', 'IndexNow')
const inx = sh(process.execPath, ['--no-warnings', 'tools/indexnow.mjs', `--since=${base}`])
const status = (inx.out.match(/IndexNow answered (\d+)/) || [])[1]
if (!inx.ok) summary.push(`g. IndexNow: FAILED (${status || 'no answer'})`)
else summary.push(`g. IndexNow: ${status ? `answered ${status}` : inx.out.split('\n').pop()}`)

// ------------------------------------------------------------------------------- h. Search Console
step('h', 'Google Search Console')
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
const pick = (html, re) => decode(((html.match(re) || [, ''])[1]).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
const parts = (html) => ({
  title: pick(html, /<title>([\s\S]*?)<\/title>/),
  h1: pick(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/),
  description: pick(html, /<meta name="description" content="([^"]*)"/),
  words: pick(html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' '), /<body[^>]*>([\s\S]*)<\/body>/).split(' ').filter(Boolean),
})
// Words changed = longer side minus the longest common subsequence (after trimming the shared start and end).
function changedWords(a, b) {
  let s = 0, e = 0
  while (s < a.length && s < b.length && a[s] === b[s]) s++
  while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++
  const x = a.slice(s, a.length - e), y = b.slice(s, b.length - e)
  if (!x.length || !y.length) return Math.max(x.length, y.length)
  let prev = new Uint32Array(y.length + 1), cur = new Uint32Array(y.length + 1)
  for (let i = 1; i <= x.length; i++) {
    for (let j = 1; j <= y.length; j++) cur[j] = x[i - 1] === y[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1])
    ;[prev, cur] = [cur, prev]
  }
  return Math.max(x.length, y.length) - prev[y.length]
}
const inSitemap = new Set([...readFileSync(join(root, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]))
const pageChanges = changes.filter((c) => c.status !== 'D' && c.file.endsWith('.html') && inSitemap.has(urlOf(c.file)))
const major = [], minor = []
for (const c of pageChanges) {
  const now = parts(sh('git', ['show', `${head}:${c.file}`], { quiet: true }).out)
  if (c.status === 'A') { major.push({ url: urlOf(c.file), why: 'NEW page', size: Infinity }); continue }
  const was = parts(sh('git', ['show', `${base}:${c.file}`], { quiet: true }).out)
  const n = changedWords(was.words, now.words)
  const head3 = ['title', 'h1', 'description'].filter((k) => was[k] !== now[k])
  const why = head3.length ? `${head3.join(', ')} changed; ${n} word(s) changed` : `${n} word(s) of ${now.words.length} changed`
  ;(head3.length || n >= MAJOR_WORDS || n >= now.words.length * MAJOR_SHARE ? major : minor).push({ url: urlOf(c.file), why, size: n })
}
major.sort((p, q) => q.size - p.size)
const today = major.slice(0, GSC_PER_DAY), later = major.slice(GSC_PER_DAY)
console.log('\n   GOOGLE SEARCH CONSOLE')
console.log('   Paste each into URL Inspection, then press "Request indexing" (at most 10 a day):')
if (today.length) for (const p of today) console.log(`     ${p.url}    (${p.why})`)
else console.log('     (none: no new pages and no major content changes in this publish)')
if (later.length) console.log(`   Tomorrow (over today's limit of ${GSC_PER_DAY}):\n` + later.map((p) => `     ${p.url}    (${p.why})`).join('\n'))
if (minor.length) console.log('   Small changes, no request needed (Google picks them up from the sitemap):\n' + minor.map((p) => `     ${p.url}    (${p.why})`).join('\n'))
summary.push(`h. Search Console: ${today.length} URL(s) to request indexing${later.length ? `, ${later.length} more tomorrow` : ''}; ${minor.length} small change(s) skipped`)

if (inx.ok) printSummary(true)
else {
  printSummary(true, `✗ Live, but IndexNow failed: run "node tools/indexnow.mjs --since=${base.slice(0, 7)}" again later.`)
  process.exitCode = 1
}
