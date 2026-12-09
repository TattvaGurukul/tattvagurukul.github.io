/*
 * Tattva Gurukul: site script.
 *   · the mobile menu
 *   · page swaps: internal links load the next page's <main> without a full reload
 *   · WhatsApp and social links from content.js
 *   · fade-up on scroll, 3D tilt on the course cards, and the page modules (fees, book)
 * Without JavaScript every link is a normal link and every page works on its own.
 */
import { applyLinks, applyWhatsApp } from './whatsapp.js'
import { initAccordion } from './accordion.js'
import { applyBindings } from './bind.js'
import { CONFIG } from './content.js'
import { countPage, initEvents } from './analytics.js'

const PAGE_MODULES = { home: './pages/home.js', courses: './pages/courses.js', fees: './pages/fees.js', book: './pages/book.js' }

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const parser = new DOMParser()

/* ---------- Menu ---------- */
const toggle = document.querySelector('.nav-toggle')
const menuOpen = () => toggle?.getAttribute('aria-expanded') === 'true'
function setMenu(open) {
  if (!toggle) return
  toggle.setAttribute('aria-expanded', String(open))
  toggle.querySelector('.visually-hidden').textContent = open ? 'Close menu' : 'Menu'
}
if (toggle) {
  toggle.addEventListener('click', () => setMenu(!menuOpen()))
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuOpen()) { setMenu(false); toggle.focus() }
  })
  document.addEventListener('click', (e) => {
    if (menuOpen() && !e.target.closest('.site-header')) setMenu(false)
  })
  matchMedia('(min-width: 900px)').addEventListener('change', (e) => { if (e.matches) setMenu(false) })
}

/* ---------- Page swap ---------- */
let navId = 0
let currentKey = keyOf(location)
const cache = new Map() // pathname+search -> Promise<{ doc, url }>

function keyOf(url) { return url.pathname + url.search }
// The header and footer keep their relative links, so they only work in the folder they were loaded in.
// A page in another folder (/online-math-tutor/ vs /) therefore loads in full instead of swapping.
const dirOf = (p) => p.slice(0, p.lastIndexOf('/') + 1)
const loadedDir = dirOf(location.pathname)
function samePage(a, b) { return normalPath(a.pathname) === normalPath(b.pathname) && a.search === b.search }
// '/courses.html' and '/courses' (pretty URLs on Netlify) are the same page; so are '/' and '/index.html'.
function normalPath(p) { return p.replace(/\.html$/, '').replace(/\/index$/, '/') }

/** The URL a click should swap to, or null to let the browser handle it. */
function swapTarget(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null
  const a = e.target.closest?.('a[href]')
  if (!a || a.hasAttribute('download') || a.hasAttribute('data-no-swap')) return null
  if (a.target && a.target !== '_self') return null
  const url = new URL(a.href, location.href)
  if (url.origin !== location.origin) return null // external, wa.me, mailto:, tel:
  if (!/(\.html|\/)$/.test(url.pathname)) return null // only pages, not files
  if (dirOf(url.pathname) !== loadedDir) return null // another folder: full load
  if (samePage(url, location) && url.hash) return null // same-page # jump: native
  return { a, url }
}

function getPage(url) {
  const key = keyOf(url)
  if (!cache.has(key)) {
    const p = fetch(url.pathname + url.search, { credentials: 'same-origin', headers: { Accept: 'text/html' } })
      .then(async (res) => {
        if (!res.ok || !(res.headers.get('content-type') || '').includes('text/html')) throw new Error(`HTTP ${res.status}`)
        const doc = parser.parseFromString(await res.text(), 'text/html')
        if (!doc.querySelector('main#main')) throw new Error('no <main id="main">')
        return { doc, finalUrl: new URL(res.url || url.href) }
      })
    p.catch(() => cache.delete(key))
    cache.set(key, p)
  }
  return cache.get(key)
}

function saveScroll() {
  try { history.replaceState({ ...(history.state || {}), tg: true, y: scrollY }, '') } catch {}
}

function updateNav() {
  document.querySelectorAll('.site-nav a').forEach((a) => {
    const link = normalPath(new URL(a.href, location.href).pathname), now = normalPath(location.pathname)
    // A folder link (like /learn/) also marks the pages inside it, as their section.
    const inside = link.length > 1 && link.endsWith('/') && now.startsWith(link)
    if (link === now) a.setAttribute('aria-current', 'page')
    else if (inside) a.setAttribute('aria-current', 'true')
    else a.removeAttribute('aria-current')
  })
}

const HEAD_SYNC = [
  ['meta[name="description"]', 'content'],
  ['meta[property="og:title"]', 'content'],
  ['meta[property="og:description"]', 'content'],
  ['meta[property="og:url"]', 'content'],
  ['link[rel="canonical"]', 'href'],
]

/**
 * Scrolls at once, never smoothly: the page has `scroll-behavior: smooth`, which would animate
 * the jump to the top of a freshly swapped page.
 */
function jumpTo(top) {
  top = Math.max(0, Math.round(top))
  try { scrollTo({ top, left: 0, behavior: 'instant' }) } catch { /* older browsers: no 'instant' */ }
  if (Math.abs(scrollY - top) > 1) {
    const root = document.documentElement
    root.style.scrollBehavior = 'auto'
    void getComputedStyle(root).scrollBehavior // apply it before scrolling
    scrollTo(0, top)
    root.style.scrollBehavior = ''
  }
}

/** Puts the fetched page in place. */
function swapIn({ doc, finalUrl }, url, { push = true, y = null } = {}) {
  const next = document.importNode(doc.querySelector('main#main'), true)
  // The hero heading's "Texts reveal" plays on the first load only, never on a swap.
  next.querySelectorAll('.t-stagger-intro').forEach((el) => el.classList.remove('t-stagger-intro'))
  document.querySelector('main#main').replaceWith(next)

  document.title = doc.title
  for (const [sel, attr] of HEAD_SYNC) {
    const from = doc.head.querySelector(sel)
    const to = document.head.querySelector(sel)
    if (from && to) to.setAttribute(attr, from.getAttribute(attr))
  }

  const target = new URL(finalUrl.pathname + url.search + url.hash, location.href)
  if (push) {
    saveScroll()
    history.pushState({ tg: true, y: 0 }, '', target.href)
  }
  currentKey = keyOf(location)
  updateNav()
  setMenu(false)

  // Scroll: to the saved place (Back/Forward), the #hash, or the top.
  const anchor = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)))
  if (y != null) jumpTo(y)
  else if (anchor) jumpTo(anchor.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(anchor).scrollMarginTop) || 0))
  else jumpTo(0)

  // Focus the new heading so screen readers announce the page.
  const h1 = next.querySelector('h1')
  if (h1) {
    h1.setAttribute('tabindex', '-1')
    h1.focus({ preventScroll: true })
  }

  initPage(next)
}

function navigate(url) {
  const id = ++navId
  let page = null
  const work = getPage(url).then((p) => (page = p))
  const change = () => { if (id === navId && page) swapIn(page, url) }
  const fail = () => { if (id === navId) location.href = url.href }

  work.then(change, fail)
}

if ('fetch' in window && 'pushState' in history) {
  history.scrollRestoration = 'manual'
  if (!history.state?.tg) history.replaceState({ ...(history.state || {}), tg: true, y: scrollY }, '')
  else if (history.state.y) addEventListener('load', () => jumpTo(history.state.y), { once: true })

  document.addEventListener('click', (e) => {
    const hit = swapTarget(e)
    if (!hit) {
      // A same-page # jump makes a new history entry: remember where we were first.
      const a = e.target.closest?.('a[href^="#"]')
      if (a) saveScroll()
      return
    }
    e.preventDefault()
    if (samePage(hit.url, location) && !hit.url.hash) {
      scrollTo({ top: 0 })
      return
    }
    navigate(hit.url)
  })

  // Prefetch on hover or focus, so most swaps are instant.
  const prefetch = (e) => {
    const a = e.target.closest?.('a[href]')
    if (!a) return
    const url = new URL(a.href, location.href)
    if (url.origin === location.origin && /(\.html|\/)$/.test(url.pathname) && dirOf(url.pathname) === loadedDir && !samePage(url, location)) getPage(url).catch(() => {})
  }
  document.addEventListener('pointerover', prefetch, { passive: true })
  document.addEventListener('focusin', prefetch)

  // Back / Forward.
  addEventListener('popstate', (e) => {
    const url = new URL(location.href)
    const y = e.state?.y ?? null
    if (keyOf(url) === currentKey) {
      // Only the #hash changed on this page.
      if (y != null) jumpTo(y)
      else if (url.hash) document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView()
      return
    }
    if (dirOf(url.pathname) !== loadedDir) { location.reload(); return }
    const id = ++navId
    getPage(url).then(
      (p) => { if (id === navId) swapIn(p, url, { push: false, y: y ?? 0 }) },
      () => location.reload(),
    )
  })
  addEventListener('pagehide', saveScroll)
}

/* ---------- Per-page setup (runs on load and after every swap) ---------- */
let observer = null
function initReveal(root) {
  if (reducedMotion.matches || !('IntersectionObserver' in window)) return
  observer ??= new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.remove('reveal-wait')
        observer.unobserve(entry.target)
      }
    }
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 })
  // Only what starts below the fold waits to fade up; what is on screen now is never hidden.
  for (const el of root.querySelectorAll('.reveal')) {
    if (el.getBoundingClientRect().top < innerHeight) continue
    el.classList.add('reveal-wait')
    observer.observe(el)
  }
}

/*
 * 3D tilt (transitions.dev) on the home course cards: the flat .t-tilt wrapper takes the pointer and
 * the card inside leans toward it, at most ±4°. Mouse and trackpad only; never on touch or reduced motion.
 */
const TILT_MAX = 8 // degrees across the whole card, so ±4° at its edges
const finePointer = matchMedia('(hover: hover) and (pointer: fine)')
function initTilt(root) {
  for (const tilt of root.querySelectorAll('.t-tilt')) {
    const card = tilt.querySelector('.t-tilt-card')
    if (!card) continue
    const reset = () => {
      card.classList.remove('is-tilting')
      card.style.setProperty('--tilt-rx', '0deg')
      card.style.setProperty('--tilt-ry', '0deg')
    }
    tilt.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !finePointer.matches || reducedMotion.matches) return
      const r = tilt.getBoundingClientRect()
      const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
      const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
      card.classList.add('is-tilting')
      card.style.setProperty('--tilt-ry', ((px - 0.5) * TILT_MAX).toFixed(2) + 'deg')
      card.style.setProperty('--tilt-rx', ((0.5 - py) * TILT_MAX).toFixed(2) + 'deg')
    })
    tilt.addEventListener('pointerleave', reset)
    tilt.addEventListener('pointercancel', reset)
  }
}

/* Floating WhatsApp: shown once the hero and stats (or the page heading) have scrolled away. */
const waFloat = document.querySelector('.wa-float')
let floatObserver = null
function initFloat(main) {
  if (!waFloat) return
  floatObserver?.disconnect()
  const target = main.querySelector('.stats') || main.querySelector('.hero') || main.querySelector('.page-head')
  if (!target || !('IntersectionObserver' in window)) { waFloat.classList.add('is-shown'); return }
  waFloat.classList.remove('is-shown')
  floatObserver = new IntersectionObserver(([entry]) => {
    waFloat.classList.toggle('is-shown', !entry.isIntersecting && entry.boundingClientRect.bottom < 0)
  })
  floatObserver.observe(target)
}

function initPage(main) {
  applyBindings(document, CONFIG)
  applyWhatsApp(document)
  applyLinks(document)
  initReveal(main)
  initTilt(main)
  initAccordion(main)
  initFloat(main)
  countPage()
  const name = main.dataset.page
  if (PAGE_MODULES[name]) {
    import(PAGE_MODULES[name]).then((m) => m.init?.(main)).catch(() => {})
  }
}

initPage(document.querySelector('main#main'))
updateNav()
initEvents()
