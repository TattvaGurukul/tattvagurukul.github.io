/*
 * Visitor counts with GoatCounter (https://www.goatcounter.com): no cookies, no personal data.
 * Off until content.js has analyticsId (your GoatCounter code, e.g. 'tattvagurukul' for
 * tattvagurukul.goatcounter.com). Counts every page, page swaps included, and every WhatsApp
 * click as an event named like "whatsapp: Maths (courses)". Never counts on localhost.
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

/** Counts every click on a WhatsApp link, once, for the whole site. */
export function initEvents() {
  if (!endpoint) return
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href*="wa.me/"]')
    if (!a) return
    const page = document.querySelector('main#main')?.dataset.page || 'page'
    const what = a.dataset.wa || (a.classList.contains('wa-float') ? 'floating button' : 'general')
    load().then((gc) => gc.count({ path: `whatsapp: ${what} (${page})`, title: 'WhatsApp click', event: true })).catch(() => {})
  }, true)
}
