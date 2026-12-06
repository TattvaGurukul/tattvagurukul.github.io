// fees.html: class format switch (One-on-one | Small group) and INR / USD / CAD switch.
// Prices come from content.js as prices[format][plan][currency]; a missing one reads "Ask for fees".
// While the chosen format has no plan prices, one "Ask fees on WhatsApp" card shows instead of the plans,
// with "From …" when prices[format].from[currency] is set.
// Motion from transitions.dev: Tabs sliding (the switches), Number pop-in (prices). The FAQ accordion is in ../accordion.js.
import { CONFIG } from '../content.js'
import { waHref, hasNumber } from '../whatsapp.js'

const CURRENCIES = ['INR', 'USD', 'CAD']
const LOCALE = { INR: 'en-IN', USD: 'en-US', CAD: 'en-CA' }
const FORMATS = ['oneOnOne', 'group']
const PLANS = ['starter', 'regular', 'course']
const FORMAT_NAMES = { oneOnOne: 'One-on-one', group: 'Small group' }
const STORE = 'tg-currency'
const STORE_FORMAT = 'tg-format'
const CAPTIONS = {
  oneOnOne: "One-on-one: personal attention, fully at your child's pace, with flexible timing.",
  group: "Small group: up to 4 kids of a similar grade and level. More interactive, with a lower fee per child.",
}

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

const price = (fmt, plan, cur) => CONFIG.prices?.[fmt]?.[plan]?.[cur]
/** Plan prices set for this format, in any currency. */
const hasPlans = (fmt) => PLANS.some((p) => CURRENCIES.some((cur) => isPrice(price(fmt, p, cur))))
/** Any price at all (plans or "from") for this format. */
const hasAny = (fmt) => hasPlans(fmt) || CURRENCIES.some((cur) => isPrice(price(fmt, 'from', cur)))

/** Plans when the format has prices, otherwise the single "ask" card (with "From …" when set). */
function showFormat(main, format, currency) {
  const plans = hasPlans(format)
  const plansBox = main.querySelector('[data-plans]')
  const ask = main.querySelector('[data-fees-ask]')
  if (plansBox) plansBox.hidden = !plans
  if (ask) ask.hidden = plans
  const from = main.querySelector('[data-fees-from]')
  if (from) {
    const v = price(format, 'from', currency)
    from.hidden = !isPrice(v)
    if (isPrice(v)) { const p = parts(v, currency); from.textContent = `From ${p.num}${p.code} a month` }
  }
  const wa = main.querySelector('[data-fees-wa]')
  if (wa) {
    wa.dataset.waFormat = FORMAT_NAMES[format]
    if (hasNumber()) wa.href = waHref('', FORMAT_NAMES[format], 'whatsappFeesText')
  }
}

export function init(main) {
  const savedCurrency = load(STORE)
  const savedFormat = load(STORE_FORMAT)
  let currency = CURRENCIES.includes(savedCurrency) ? savedCurrency : (CURRENCIES.includes(CONFIG.defaultCurrency) ? CONFIG.defaultCurrency : 'INR')
  let format = FORMATS.includes(savedFormat) ? savedFormat : (FORMATS.includes(CONFIG.defaultFormat) ? CONFIG.defaultFormat : 'oneOnOne')

  const caption = main.querySelector('[data-format-caption]')
  const describe = () => { if (caption) caption.textContent = CAPTIONS[format] }
  render(main, format, currency, false)
  showFormat(main, format, currency)
  describe()

  // The format switch always shows: it also says what each format is.
  // The currency switch shows only while the chosen format has a price in some currency.
  const formatToggle = main.querySelector('[data-format]')
  const currencyToggle = main.querySelector('[data-currency]')
  let currencyReady = false
  const syncCurrency = () => {
    if (!currencyToggle) return
    const show = hasAny(format)
    if (show && !currencyReady) {
      currencyReady = true
      initSwitch(currencyToggle, currency, (v) => { currency = v; save(STORE, v); render(main, format, currency, true); showFormat(main, format, currency) })
    }
    currencyToggle.hidden = !show
  }
  syncCurrency()
  if (formatToggle) {
    initSwitch(formatToggle, format, (v) => {
      format = v; save(STORE_FORMAT, v); describe()
      render(main, format, currency, true); showFormat(main, format, currency); syncCurrency()
    })
  }
}
