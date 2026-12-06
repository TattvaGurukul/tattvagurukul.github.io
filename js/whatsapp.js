// WhatsApp links, built from the one number and message in content.js.
import { CONFIG } from './content.js'

const digits = (value) => String(value || '').replace(/\D/g, '')

/** True once a real number is set in content.js. */
export const hasNumber = () => digits(CONFIG.whatsappNumber).length >= 8

/**
 * A message from content.js (whatsappText unless another key is given, e.g. 'whatsappFeesText'), with the
 * subject ('Maths', 'Coding', 'AI') and the class format ('One-on-one', 'Small group') filled in when given.
 */
export function waMessage(subject = '', format = '', key = 'whatsappText') {
  let text = CONFIG[key] || CONFIG.whatsappText
  if (subject) text = text.replace(/(Subject:?) __/, (m, label) => `${label} ${subject}`)
  if (format) text = text.replace(/(Format:?) __/, (m, label) => `${label} ${format}`)
  return text
}

/** https://wa.me/<number>?text=<message> */
export function waHref(subject = '', format = '', key) {
  return `https://wa.me/${digits(CONFIG.whatsappNumber)}?text=${encodeURIComponent(waMessage(subject, format, key))}`
}

/**
 * Rewrites every <a data-wa="…"> under root from the config. The value of data-wa is the subject
 * ('' for none), data-wa-format the class format and data-wa-msg the message key. Until a number is set, the plain href written in the HTML is left as it is.
 */
export function applyWhatsApp(root = document) {
  const shown = String(CONFIG.whatsappDisplay || '').trim()
  if (shown) root.querySelectorAll('[data-wa-text]').forEach((el) => { el.textContent = shown })
  if (!hasNumber()) return
  root.querySelectorAll('a[data-wa]').forEach((a) => { a.href = waHref(a.dataset.wa, a.dataset.waFormat, a.dataset.waMsg) })
}

/**
 * Fills <a data-link="instagram|youtube|email"> from the config. Anything marked
 * data-needs="instagram|youtube|email" stays hidden until that value is set, so no
 * placeholder link is ever shown. <a data-link-text> also shows the value as its text.
 */
export function applyLinks(root = document) {
  const value = (kind) => String(CONFIG.links?.[kind] || '').trim()
  root.querySelectorAll('[data-needs]').forEach((el) => { el.hidden = !value(el.dataset.needs) })
  root.querySelectorAll('a[data-link]').forEach((a) => {
    const v = value(a.dataset.link)
    if (!v) return
    a.href = a.dataset.link === 'email' ? `mailto:${v}` : v
    if (a.hasAttribute('data-link-text')) a.textContent = v
  })
}
