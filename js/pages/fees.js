// fees.html: class format switch (One-on-one | Small group) and INR / USD / CAD switch.
// Prices come from content.js as prices[format][plan][currency]; a missing one reads "Ask for fees".
// Motion from transitions.dev: Tabs sliding (the switch), Number pop-in (prices), Accordion (FAQ).
import { CONFIG } from '../content.js'

const CURRENCIES = ['INR', 'USD', 'CAD']
const LOCALE = { INR: 'en-IN', USD: 'en-US', CAD: 'en-CA' }
const FORMATS = ['oneOnOne', 'group']
const STORE = 'tg-currency'
const STORE_FORMAT = 'tg-format'

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const ms = (name, fallback) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name))
  return Number.isFinite(v) ? v : fallback
}
const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0
const el = (tag, cls, text) => {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (text != null) e.textContent = text
  return e
}

/** "₹2,000" + "" or "$30" + " USD": the number part pops in, the currency code just changes. */
function parts(amount, currency) {
  const n = new Intl.NumberFormat(LOCALE[currency], { maximumFractionDigits: 0 }).format(amount)
  return currency === 'INR' ? { num: `₹${n}`, code: '' } : { num: `$${n}`, code: ` ${currency}` }
}

/**
 * Number pop-in: each changed digit swaps on a 3D drum. Leading characters the old and new number
 * share stay still, and so does anything that is not a digit (₹, $, commas).
 */
function setDigits(group, from, to) {
  let same = 0
  while (same < from.length && same < to.length && from[same] === to[same]) same++
  group.classList.remove('is-animating')
  group.replaceChildren()
  ;[...to].forEach((ch, i) => {
    const fresh = el('span', 't-digit', ch)
    if (i < same || !/\d/.test(ch)) {
      fresh.dataset.same = ''
      group.append(fresh)
      return
    }
    const slot = el('span', 't-digit-slot')
    const fromEnd = to.length - 1 - i
    if (fromEnd === 1) slot.dataset.stagger = '1'
    else if (fromEnd === 0) slot.dataset.stagger = '2'
    const oldCh = from[from.length - (to.length - i)]
    if (oldCh && /\d/.test(oldCh)) slot.append(el('span', 't-digit-old', oldCh))
    slot.append(fresh)
    group.append(slot)
  })
  if (from === to) return
  void group.offsetHeight // restart the animation
  group.classList.add('is-animating')
}
// Once an old digit has left, drop it, so a copied price reads right.
const dropOld = (e) => { if (e.target.classList?.contains('t-digit-old')) e.target.remove() }

function render(main, format, currency, animate) {
  main.querySelectorAll('[data-price]').forEach((p) => {
    const amount = CONFIG.prices?.[format]?.[p.dataset.price]?.[currency]
    const next = isPrice(amount) ? parts(amount, currency) : null
    const prev = p._price
    p._price = next
    const unit = p.dataset.unit || ''
    const spoken = next ? `${next.num}${next.code} ${unit}` : ''

    if (animate && prev && next) {
      p.querySelector('.visually-hidden').textContent = spoken
      p.querySelector('.price-code').textContent = next.code
      setDigits(p.querySelector('.t-digit-group'), prev.num, next.num)
      return
    }
    p.textContent = ''
    if (next) {
      // Screen readers get the price as one piece of text; the split-up digits are for the eye only.
      p.classList.remove('ask')
      const shown = el('span')
      shown.setAttribute('aria-hidden', 'true')
      const group = el('span', 't-digit-group')
      group.addEventListener('animationend', dropOld)
      setDigits(group, next.num, next.num)
      shown.append(group, el('span', 'price-code', next.code), ' ', el('small', '', unit))
      p.append(el('span', 'visually-hidden', spoken), shown)
    } else {
      p.classList.add('ask')
      p.textContent = 'Ask for fees'
    }
    // Price ↔ "Ask for fees": a plain cross-fade.
    if (animate && !prev !== !next && !reduced()) {
      p.animate?.([{ opacity: 0, filter: 'blur(2px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 250, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
    }
  })
}

/** Tabs sliding: the pill moves to the checked option. Placed without animation on first paint and resize. */
function initPill(toggle) {
  const pill = toggle.querySelector('.t-tabs-pill')
  if (!pill) return () => {}
  toggle.classList.add('has-pill')
  const place = (animate) => {
    const label = toggle.querySelector('input:checked')?.closest('label')
    if (!label) return
    if (!animate) pill.style.transition = 'none'
    pill.style.transform = `translateX(${label.offsetLeft}px)`
    pill.style.width = `${label.offsetWidth}px`
    if (!animate) {
      void pill.offsetWidth
      pill.style.transition = ''
    }
  }
  const onResize = () => (toggle.isConnected ? place(false) : removeEventListener('resize', onResize))
  addEventListener('resize', onResize)
  document.fonts?.ready.then(() => toggle.isConnected && place(false))
  requestAnimationFrame(() => place(false))
  return place
}

/**
 * Accordion on the native <details>: it still opens and closes itself without JS, and keeps its
 * built-in keyboard and screen reader behaviour. With JS, data-open drives the grow / shrink, and
 * closing waits for the panel to shrink before the <details> really closes.
 */
function initAccordion(main) {
  for (const d of main.querySelectorAll('details.t-acc')) {
    d.dataset.open = String(d.open)
    d.querySelector('summary')?.addEventListener('click', (e) => {
      e.preventDefault()
      clearTimeout(d._closing)
      if (d.dataset.open === 'true') {
        d.dataset.open = 'false'
        d._closing = setTimeout(() => { d.open = false }, reduced() ? 0 : ms('--acc-collapse', 250))
      } else {
        d.open = true
        void d.offsetHeight // render the closed panel first, so it grows from 0
        d.dataset.open = 'true'
      }
    })
    // Opened or closed some other way (find in page, for example): follow along.
    d.addEventListener('toggle', () => { d.dataset.open = String(d.open) })
  }
}

/** Shows a switch, checks the current value, and calls onChange with each new one. */
function initSwitch(toggle, value, onChange) {
  toggle.hidden = false
  toggle.querySelectorAll('input').forEach((input) => { input.checked = input.value === value })
  const movePill = initPill(toggle)
  toggle.querySelectorAll('input').forEach((input) => {
    input.addEventListener('change', () => {
      movePill(true)
      onChange(input.value)
    })
  })
}

const load = (key) => { try { return localStorage.getItem(key) } catch { return null } }
const save = (key, v) => { try { localStorage.setItem(key, v) } catch {} }

export function init(main) {
  initAccordion(main)

  const anyPrice = FORMATS.some((fmt) =>
    Object.values(CONFIG.prices?.[fmt] || {}).some((plan) => CURRENCIES.some((c) => isPrice(plan?.[c]))))
  const savedCurrency = load(STORE)
  const savedFormat = load(STORE_FORMAT)
  let currency = CURRENCIES.includes(savedCurrency) ? savedCurrency : (CURRENCIES.includes(CONFIG.defaultCurrency) ? CONFIG.defaultCurrency : 'INR')
  let format = FORMATS.includes(savedFormat) ? savedFormat : (FORMATS.includes(CONFIG.defaultFormat) ? CONFIG.defaultFormat : 'oneOnOne')

  render(main, format, currency, false)
  if (!anyPrice) return // nothing to switch between: every plan reads "Ask for fees"

  const formatToggle = main.querySelector('[data-format]')
  const currencyToggle = main.querySelector('[data-currency]')
  if (formatToggle) initSwitch(formatToggle, format, (v) => { format = v; save(STORE_FORMAT, v); render(main, format, currency, true) })
  if (currencyToggle) initSwitch(currencyToggle, currency, (v) => { currency = v; save(STORE, v); render(main, format, currency, true) })
}
