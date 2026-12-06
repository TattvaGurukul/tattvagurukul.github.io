#!/usr/bin/env node
/*
 * Copies the settings in js/content.js into the static files, so that search engines and visitors
 * without JavaScript see the same domain, WhatsApp number and links as everyone else.
 *
 *   node tools/apply-config.mjs           (run from the site folder; needs Node 18+, no packages)
 *
 * It updates, in every .html file plus sitemap.xml and robots.txt:
 *   · the domain (canonical, Open Graph, JSON-LD, sitemap, robots) → CONFIG.siteUrl
 *   · every <a data-wa="…">            → https://wa.me/<number>?text=<message>
 *   · every <a data-link="instagram|youtube|email"> → CONFIG.links
 * Values still empty in content.js are left as they are. Safe to run again at any time.
 * This is a one-off editing helper, not a build step: the site never needs it to run.
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'js/content.js'), 'utf8')
const { CONFIG } = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(source))

const digits = String(CONFIG.whatsappNumber || '').replace(/\D/g, '')
const siteUrl = String(CONFIG.siteUrl || '').replace(/\/+$/, '')
const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

function waHref(subject) {
  const text = subject ? CONFIG.whatsappText.replace('Subject: __', `Subject: ${subject}`) : CONFIG.whatsappText
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}
function linkHref(kind) {
  const value = CONFIG.links?.[kind]
  if (!value) return null
  return kind === 'email' ? `mailto:${value}` : value
}

// The domain now in the pages: read from index.html's og:url.
const index = readFileSync(join(root, 'index.html'), 'utf8')
const oldSite = (index.match(/<meta property="og:url" content="(https?:\/\/[^/"]+)/) || [])[1]

function setHref(tag, href) {
  return /\shref="[^"]*"/.test(tag) ? tag.replace(/\shref="[^"]*"/, ` href="${escapeAttr(href)}"`) : tag
}

let changed = 0
const files = readdirSync(root).filter((f) => f.endsWith('.html')).concat(['sitemap.xml', 'robots.txt'])
for (const file of files) {
  const path = join(root, file)
  let text
  try { text = readFileSync(path, 'utf8') } catch { continue }
  const before = text

  if (siteUrl && oldSite && siteUrl !== oldSite) text = text.split(oldSite).join(siteUrl)

  if (file.endsWith('.html')) {
    text = text.replace(/<a\b[^>]*>/g, (tag) => {
      const wa = tag.match(/\sdata-wa="([^"]*)"/)
      if (wa && digits.length >= 8) return setHref(tag, waHref(wa[1]))
      const link = tag.match(/\sdata-link="([a-z]+)"/)
      if (link) {
        const href = linkHref(link[1])
        if (href) return setHref(tag, href)
      }
      return tag
    })
  }

  if (text !== before) {
    writeFileSync(path, text)
    changed++
    console.log('updated', file)
  }
}

const missing = []
if (digits.length < 8) missing.push('whatsappNumber')
for (const k of ['instagram', 'youtube', 'email']) if (!CONFIG.links?.[k]) missing.push(`links.${k}`)
if (!siteUrl || /\.example$/.test(siteUrl)) missing.push('siteUrl (still the placeholder)')
console.log(`\n${changed} file(s) updated.` + (missing.length ? `\nStill to fill in js/content.js: ${missing.join(', ')}` : '\nAll settings applied.'))
