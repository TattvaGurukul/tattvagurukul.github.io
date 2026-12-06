// index.html: parent reviews from content.js. The section stays hidden while there are none.
import { CONFIG } from '../content.js'

const el = (tag, cls, text) => {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (text) e.textContent = text
  return e
}

export function init(main) {
  const section = main.querySelector('[data-reviews]')
  const list = section?.querySelector('[data-review-list]')
  const reviews = (CONFIG.reviews || []).filter((r) => r && r.quote && r.name)
  if (!section || !list || !reviews.length) return
  list.replaceChildren(...reviews.map((r) => {
    const card = el('figure', 'review-card')
    const quote = el('blockquote')
    quote.append(el('p', '', `“${r.quote}”`))
    const cap = el('figcaption')
    cap.append(el('strong', '', r.name))
    if (r.detail) cap.append(el('span', '', r.detail))
    card.append(quote, cap)
    return card
  }))
  section.hidden = false
}
