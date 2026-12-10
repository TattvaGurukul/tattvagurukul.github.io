#!/usr/bin/env node
/*
 * Copies the settings in js/content.js into the static files, so that search engines and visitors
 * without JavaScript see the same domain, WhatsApp number and links as everyone else.
 *
 *   node tools/apply-config.mjs           (run from the site folder; needs Node 18+, no packages)
 *
 * It updates, in every .html file plus sitemap.xml and robots.txt:
 *   · the site address (canonical, Open Graph, JSON-LD, sitemap, robots) → CONFIG.siteUrl
 *   · every <a data-wa="…">            → https://wa.me/<number>?text=<message>
 *   · every <a data-link="instagram|youtube|email"> → CONFIG.links ("#" while a link is empty)
 *   · every element with data-needs="instagram|youtube|email" → hidden while that link is empty
 *   · <a data-link-text> → the email address as its text; <… data-wa-text> → CONFIG.whatsappDisplay
 *   · data-cfg-needs / data-cfg-not → hidden or shown; data-cfg → text; data-cfg-src → src (see js/bind.js)
 *   · 404.html: its root paths ("/" on a domain, "/repo/" on GitHub Pages) follow the path of siteUrl
 * Safe to run again at any time. This is an editing helper, not a build step: the site never needs it.
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { cfgTest, cfgText } from '../js/bind.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'js/content.js'), 'utf8')
const { CONFIG } = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(source))

const digits = String(CONFIG.whatsappNumber || '').replace(/\D/g, '')
const siteUrl = String(CONFIG.siteUrl || '').replace(/\/+$/, '')
const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
const escapeText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const linkValue = (kind) => String(CONFIG.links?.[kind] || '').trim()

function waHref(subject, key) {
  let text = CONFIG[key] || CONFIG.whatsappText
  if (subject) text = text.replace(/(Subject:?) __/, (m, label) => `${label} ${subject}`)
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}
function linkHref(kind) {
  const value = linkValue(kind)
  if (!value) return '#'
  return kind === 'email' ? `mailto:${value}` : value
}

// The site address now in the pages, path included: index.html's og:url without its last slash.
const index = readFileSync(join(root, 'index.html'), 'utf8')
const oldSite = ((index.match(/<meta property="og:url" content="(https?:\/\/[^"]+)"/) || [])[1] || '').replace(/\/+$/, '')
// 404.html can be served at any depth, so it uses root paths.
const basePath = (() => { try { return new URL(siteUrl + '/').pathname } catch { return '/' } })()

function setHref(tag, href) {
  return /\shref="[^"]*"/.test(tag) ? tag.replace(/\shref="[^"]*"/, ` href="${escapeAttr(href)}"`) : tag
}
function setHidden(tag, hide) {
  const has = /\shidden(?=[\s>])/.test(tag)
  if (hide && !has) return tag.replace(/>$/, ' hidden>')
  if (!hide && has) return tag.replace(/\shidden(?=[\s>])/, '')
  return tag
}

let changed = 0
// Every .html page, including pages in folders (landing pages, /learn/), plus sitemap.xml and robots.txt.
const SKIP = new Set(['.git', 'node_modules', 'tools', 'audit', 'content'])
// Search Console verification files (google<code>.html) must stay byte for byte as Google issued them.
const VERIFY = /^google[0-9a-f]+\.html$/
const htmlFiles = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => {
  const rel = dir ? `${dir}/${e.name}` : e.name
  if (e.isDirectory()) return SKIP.has(e.name) ? [] : htmlFiles(rel)
  return e.name.endsWith('.html') && !e.name.endsWith('.tmp.html') && !VERIFY.test(e.name) ? [rel] : []
})
const files = htmlFiles('').concat(['sitemap.xml', 'robots.txt', 'site.webmanifest'])
for (const file of files) {
  const path = join(root, file)
  let text
  try { text = readFileSync(path, 'utf8') } catch { continue }
  const before = text

  if (siteUrl && oldSite && siteUrl !== oldSite) text = text.split(oldSite).join(siteUrl)

  if (file.endsWith('.html')) {
    text = text.replace(/<a\b[^>]*>/g, (tag) => {
      const wa = tag.match(/\sdata-wa="([^"]*)"/)
      if (wa && digits.length >= 8) return setHref(tag, waHref(wa[1], (tag.match(/\sdata-wa-msg="([^"]*)"/) || [])[1]))
      const link = tag.match(/\sdata-link="([a-z]+)"/)
      if (link) return setHref(tag, linkHref(link[1]))
      return tag
    })
    // Whatever needs a link that is still empty stays hidden; it shows once the link is set.
    text = text.replace(/<[a-z]+\b[^>]*\sdata-needs="([a-z]+)"[^>]*>/g, (tag, kind) => setHidden(tag, !linkValue(kind)))
    // Settings shown on the page (js/bind.js does the same in the browser).
    text = text.replace(/<[a-z]+\b[^>]*\sdata-cfg-needs="([^"]+)"[^>]*>/g, (tag, expr) => setHidden(tag, !cfgTest(CONFIG, expr)))
    text = text.replace(/<[a-z]+\b[^>]*\sdata-cfg-not="([^"]+)"[^>]*>/g, (tag, expr) => setHidden(tag, cfgTest(CONFIG, expr)))
    text = text.replace(/(<([a-z]+)\b[^>]*\sdata-cfg="([^"]+)"[^>]*>)[^<]*(<\/\2>)/g,
      (m, open, tagName, path, close) => open + escapeText(cfgText(CONFIG, path)) + close)
    text = text.replace(/<img\b[^>]*\sdata-cfg-src="([^"]+)"[^>]*>/g, (tag, path) => {
      const src = cfgText(CONFIG, path)
      const clean = tag.replace(/\ssrc="[^"]*"/, '')
      return src ? clean.replace(/^<img/, `<img src="${escapeAttr(src)}"`) : clean
    })
    // Contact details shown as text.
    const email = linkValue('email')
    if (email) text = text.replace(/(<a\b[^>]*\sdata-link-text[^>]*>)[^<]*(<\/a>)/g, (m, open, close) => open + escapeText(email) + close)
    const shown = String(CONFIG.whatsappDisplay || '').trim()
    if (shown) text = text.replace(/(<([a-z]+)\b[^>]*\sdata-wa-text[^>]*>)[^<]*(<\/\2>)/g, (m, open, tagName, close) => open + escapeText(shown) + close)
    // Home page: Google Search Console and Bing Webmaster Tools verification tags, only for a real code.
    if (file === 'index.html') {
      text = text.replace(/<meta name="(google-site-verification|msvalidate\.01)" content="[^"]*">\n/g, '')
      const real = (v) => { const s = String(v || '').trim(); return s && s !== 'REPLACE_ME' ? s : '' }
      const tags = [['google-site-verification', real(CONFIG.googleSiteVerification)], ['msvalidate.01', real(CONFIG.bingSiteVerification)]]
        .filter(([, v]) => v).map(([n, v]) => `<meta name="${n}" content="${escapeAttr(v)}">\n`).join('')
      if (tags) text = text.replace(/(<link rel="canonical"[^>]*>\n)/, `${tags}$1`)
    }
    // 404.html: move every root path to the base path of siteUrl.
    if (file === '404.html') {
      const old = (text.match(/<meta name="tg-base" content="([^"]*)">/) || [])[1]
      if (old && old !== basePath) {
        text = text
          .replace(/\s(href|src|srcset)="([^"]*)"/g, (m, attr, v) => (v.startsWith(old) ? ` ${attr}="${basePath}${v.slice(old.length)}"` : m))
          .replace(`<meta name="tg-base" content="${old}">`, `<meta name="tg-base" content="${basePath}">`)
      }
    }
  }

  if (text !== before) {
    writeFileSync(path, text)
    changed++
    console.log('updated', file)
  }
}

const missing = []
if (digits.length < 8) missing.push('whatsappNumber')
for (const k of ['instagram', 'youtube', 'email']) if (!linkValue(k)) missing.push(`links.${k} (its links stay hidden)`)
if (!siteUrl || /\.example$/.test(siteUrl)) missing.push('siteUrl (still the placeholder)')
console.log(`\n${changed} file(s) updated.` + (missing.length ? `\nStill to fill in js/content.js: ${missing.join(', ')}` : '\nAll settings applied.'))
