// courses.html: student projects from content.js. The section stays hidden while there are none.
import { CONFIG } from '../content.js'

const el = (tag, cls, text) => {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (text) e.textContent = text
  return e
}

export function init(main) {
  const section = main.querySelector('[data-projects]')
  const list = section?.querySelector('[data-project-list]')
  const projects = (CONFIG.projects || []).filter((p) => p && p.title)
  if (!section || !list || !projects.length) return
  list.replaceChildren(...projects.map((p) => {
    const card = el('article', 'project-card')
    if (p.image) {
      const img = el('img')
      img.src = p.image
      img.alt = p.title
      img.width = 800
      img.height = 600
      img.loading = 'lazy'
      img.decoding = 'async'
      card.append(img)
    }
    const body = el('div', 'project-body')
    body.append(el('h3', '', p.title))
    if (p.grade) body.append(el('span', 'grade', p.grade))
    if (p.line) body.append(el('p', '', p.line))
    card.append(body)
    return card
  }))
  section.hidden = false
}
