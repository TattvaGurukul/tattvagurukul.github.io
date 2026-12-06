// Accordion (transitions.dev) on every FAQ: native <details class="t-acc">, animated when JS runs.
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const ms = (name, fallback) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name))
  return Number.isFinite(v) ? v : fallback
}

/**
 * Accordion on the native <details>: it still opens and closes itself without JS, and keeps its
 * built-in keyboard and screen reader behaviour. With JS, data-open drives the grow / shrink, and
 * closing waits for the panel to shrink before the <details> really closes.
 */
export function initAccordion(main) {
  for (const d of main.querySelectorAll('details.t-acc:not([data-open])')) {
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

