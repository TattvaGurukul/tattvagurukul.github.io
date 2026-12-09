/*
 * Visitor counts with GoatCounter (https://www.goatcounter.com): no cookies, no personal data.
 * Off until content.js has analyticsId (your GoatCounter code, e.g. 'tattvagurukul' for
 * tattvagurukul.goatcounter.com). GoatCounter itself never counts visits from localhost.
 *
 * Counted: every page (page swaps included), and these clicks as events (dashboard → "Events"):
 *   whatsapp: Math (courses)        a WhatsApp link: its subject, and the page it was on
 *   demo: cta (online-math-tutor)   a link to the booking page: where on the page, and the page
 *   form: sent (book)               the booking form, sent successfully
 *   link: instagram (home)          Instagram, YouTube, email and the guides' RSS feed
 * Events carry no personal data: only which button, and on which page.
 */
import { CONFIG } from './content.js'

const id = String(CONFIG.analyticsId || '').trim()
const endpoint = !id ? '' : /^https?:\/\//.test(id) ? id : `https://${id}.goatcounter.com/count`

let ready = null
function load() {
  if (!endpoint) return Promise.reject(new Error('analytics off'))
  ready ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.async = true
    s.src = 'https://gc.zgo.at/count.js'
    s.dataset.goatcounter = endpoint
    // We count each page ourselves, so page swaps are counted too.
    s.dataset.goatcounterSettings = JSON.stringify({ no_onload: true })
    s.onload = () => (window.goatcounter?.count ? resolve(window.goatcounter) : reject(new Error('no goatcounter')))
    s.onerror = reject
    document.head.append(s)
  })
  ready.catch(() => {})
  return ready
}

/** Counts the page now shown. Call on load and after every page swap. */
export function countPage() {
  if (!endpoint) return
  load().then((gc) => gc.count({ path: location.pathname + location.search, title: document.title })).catch(() => {})
}

/** The page's short name: data-page on <main> ("fees"), or for landing pages and guides the last part of the path. */
function pageName() {
  const named = document.querySelector('main#main')?.dataset.page
  if (named && named !== 'landing' && named !== 'article') return named
  const parts = location.pathname.replace(/\/index\.html$|\.html$/, '').split('/').filter(Boolean)
  return parts.pop() || 'home'
}

/** Where on the page a link sits: header, footer, the closing call to action, or the page body. */
function placeOf(a) {
  if (a.closest('.site-header')) return 'header'
  if (a.closest('footer')) return 'footer'
  if (a.closest('.cta-band')) return 'cta'
  if (a.closest('.hero, .page-head')) return 'top'
  return 'body'
}

/** Counts one event, such as "demo: cta (fees)". */
export function countEvent(name, title = 'Click') {
  if (!endpoint) return
  load().then((gc) => gc.count({ path: `${name} (${pageName()})`, title, event: true })).catch(() => {})
}

/** Counts the clicks listed at the top of this file, once, for the whole site. */
export function initEvents() {
  if (!endpoint) return
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]')
    if (!a) return
    const href = a.getAttribute('href')
    if (href.includes('wa.me/')) {
      countEvent(`whatsapp: ${a.dataset.wa || (a.classList.contains('wa-float') ? 'floating button' : 'general')}`, 'WhatsApp click')
    } else if (/(^|\/)book\.html(\?|#|$)/.test(href)) {
      countEvent(`demo: ${placeOf(a)}`, 'Book a demo click')
    } else if (a.dataset.link || href.startsWith('mailto:') || href.endsWith('feed.xml')) {
      countEvent(`link: ${a.dataset.link || (href.startsWith('mailto:') ? 'email' : 'rss')}`, 'Link click')
    }
  }, true)
}
