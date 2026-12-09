// book.html: the WhatsApp message takes the subject from ?subject= and the class format from ?format=,
// and the optional Formspree form.
// Motion from transitions.dev: Error state shake (invalid fields), Success check + Toast (sent).
import { CONFIG } from '../content.js'
import { hasNumber, waHref, waMessage } from '../whatsapp.js'
import { countEvent } from '../analytics.js'

const SUBJECTS = { maths: 'Math', coding: 'Coding', ai: 'AI' }
// ?format= values we accept, and the words they put in the message and the form.
const FORMATS = { 'one-on-one': 'One-on-one', group: 'Small group' }
const FORMAT_ALIASES = { oneonone: 'one-on-one', '1on1': 'one-on-one', '1-1': 'one-on-one', one: 'one-on-one', 'small-group': 'group', smallgroup: 'group', small: 'group' }
const formatKey = (v) => { const k = String(v || '').toLowerCase(); return FORMATS[k] ? k : (FORMAT_ALIASES[k] || '') }
const TOAST_MS = 5000 // how long the "sent" toast stays up

const ms = (name, fallback) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name))
  return Number.isFinite(v) ? v : fallback
}

/** Error state shake: red border, the field's message, one shake. It stays until the field is changed. */
function showError(control) {
  const wrap = control.closest('.t-input-wrap')
  const msg = wrap?.querySelector('.t-error-msg')
  wrap?.classList.add('is-error')
  control.classList.add('is-error')
  control.setAttribute('aria-invalid', 'true')
  if (msg) control.setAttribute('aria-describedby', msg.id)
  control.classList.remove('is-shaking')
  void control.offsetWidth // replay the shake
  control.classList.add('is-shaking')
  clearTimeout(control._shake)
  control._shake = setTimeout(() => control.classList.remove('is-shaking'), ms('--shake-dur-a', 80) * 2 + ms('--shake-dur-b', 60) * 2 + 20)
}
function clearError(control) {
  control.closest('.t-input-wrap')?.classList.remove('is-error')
  control.classList.remove('is-error')
  control.removeAttribute('aria-invalid')
  control.removeAttribute('aria-describedby')
}

/**
 * Toast open / close with a Success check inside. The form's own status line says the same words to
 * screen readers, so the toast is for the eye only. It sits in <main>, so a page swap removes it.
 */
function showToast(main, text) {
  main.querySelector('.toast')?.remove()
  const toast = document.createElement('div')
  toast.className = 'toast t-toast'
  toast.setAttribute('aria-hidden', 'true')
  toast.innerHTML = '<span class="t-success-check" data-state="out"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"'
    + ' stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span></span>'
  toast.lastChild.textContent = text
  main.append(toast)
  const path = toast.querySelector('path')
  const len = String(Math.ceil(path.getTotalLength()) + 1)
  path.style.strokeDasharray = len
  path.style.strokeDashoffset = len
  void toast.offsetWidth
  toast.classList.add('is-open')
  toast.firstChild.dataset.state = 'in'
  setTimeout(() => {
    toast.classList.remove('is-open')
    setTimeout(() => toast.remove(), ms('--toast-close', 250) + 50)
  }, TOAST_MS)
}

function setWhatsApp(link, key, fmt) {
  const subject = SUBJECTS[key] || ''
  const format = FORMATS[fmt] || ''
  link.dataset.wa = subject
  if (hasNumber()) {
    link.href = waHref(subject, format)
  } else {
    // No number in content.js yet: keep the number written in the HTML, change only the message.
    const url = new URL(link.href)
    url.search = '?text=' + encodeURIComponent(waMessage(subject, format)) // %20 for spaces, not '+'
    link.href = url.href
  }
}

function initForm(form, key, fmt, main) {
  const endpoint = (CONFIG.formspreeEndpoint || '').trim()
  if (!/^https:\/\/formspree\.io\//.test(endpoint)) return // no endpoint: the form stays hidden
  form.hidden = false
  form.action = endpoint
  const select = form.querySelector('#f-subject')
  if (SUBJECTS[key]) select.value = SUBJECTS[key]
  if (FORMATS[fmt]) form.querySelector('#f-format').value = FORMATS[fmt]

  const status = form.querySelector('.form-status')
  const button = form.querySelector('button[type=submit]')
  const controls = [...form.querySelectorAll('.t-input')]
  for (const c of controls) {
    // Typing or choosing clears that field's error straight away.
    c.addEventListener('input', () => clearError(c))
    c.addEventListener('change', () => clearError(c))
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    status.className = 'form-status'
    if (!form.checkValidity()) {
      status.textContent = 'Please fill in your name, phone, grade, subject, class format and country.'
      status.classList.add('err')
      for (const c of controls) (c.checkValidity() ? clearError(c) : showError(c))
      form.querySelector(':invalid')?.focus()
      return
    }
    button.disabled = true
    status.textContent = 'Sending…'
    try {
      const res = await fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      if (!res.ok) throw new Error(String(res.status))
      form.reset()
      controls.forEach(clearError)
      status.textContent = "Thank you! We'll be in touch soon to fix a time."
      status.classList.add('ok')
      showToast(main, 'Thank you! Your details have been sent.')
      countEvent('form: sent', 'Booking form sent')
    } catch {
      status.textContent = 'Sorry, that did not go through. Please message us on WhatsApp instead.'
      status.classList.add('err')
    } finally {
      button.disabled = false
    }
  })
}

export function init(main) {
  const params = new URLSearchParams(location.search)
  let key = (params.get('subject') || '').toLowerCase()
  let fmt = formatKey(params.get('format'))
  if (!SUBJECTS[key]) key = ''
  const link = main.querySelector('#book-wa')

  if (link) {
    setWhatsApp(link, key, fmt)
    const pickers = [
      [main.querySelector('[data-subjects]'), () => key, (v) => { key = v }],
      [main.querySelector('[data-formats]'), () => fmt, (v) => { fmt = v }],
    ]
    for (const [picker, get, set] of pickers) {
      if (!picker) continue
      picker.hidden = false
      picker.querySelectorAll('input').forEach((input) => {
        input.checked = input.value === get()
        input.addEventListener('change', () => { set(input.value); setWhatsApp(link, key, fmt) })
      })
    }
  }
  const form = main.querySelector('#book-form')
  if (form) initForm(form, key, fmt, main)
}
