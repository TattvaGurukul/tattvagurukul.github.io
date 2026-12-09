/*
 * A small Markdown renderer for the pages in content/. No packages needed.
 *
 * Blocks (separated by blank lines):
 *   ## Heading {#id}          starts a new page section (sections alternate plain / tinted) with an H2
 *   ### Heading               H3
 *   paragraph text            <p>
 *   - item / 1. item          lists
 *   | a | b |                 table (the first row is the header; the |---| row is skipped)
 *   <tag …>                   raw HTML (e.g. an inline SVG figure), passed through until a blank line
 *   :::steps / :::faq / :::cards / :::note   … :::
 *                             steps, FAQ accordion, cards and a note box. Inside steps, faq and cards,
 *                             each "### Title" starts an item; its body is ordinary Markdown.
 * Inline: **bold**, *italic*, `code`, [text](url). "~/" at the start of a URL means the site root
 * (made relative for the page's depth). External links get rel="noopener".
 */

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function inline(text, prefix) {
  const codes = []
  let s = esc(text).replace(/`([^`]+)`/g, (m, c) => `\u0000${codes.push(c) - 1}\u0000`)
  s = s
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => {
      const href = u.replace(/^~\//, prefix)
      const ext = /^https?:/.test(href) ? ' rel="noopener"' : ''
      return `<a href="${href}"${ext}>${t}</a>`
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>')
  return s.replace(/\u0000(\d+)\u0000/g, (m, i) => `<code>${codes[+i]}</code>`)
}

const raw = (html, prefix) => html.replace(/(href|src|srcset)="~\//g, `$1="${prefix}`)

/** Splits lines into blocks; fenced ::: blocks stay whole. */
function blocks(lines) {
  const out = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!line.trim()) continue
    const fence = line.match(/^:::(\w+)\s*$/)
    if (fence) {
      const body = []
      let depth = 1
      for (i++; i < lines.length; i++) {
        if (/^:::\w+/.test(lines[i])) depth++
        else if (/^:::\s*$/.test(lines[i]) && --depth === 0) break
        body.push(lines[i])
      }
      out.push({ type: 'fence', name: fence[1], body })
      continue
    }
    if (/^#{2,3} /.test(line)) { out.push({ type: 'heading', line }); continue }
    if (/^<pre[\s>]/.test(line)) {
      const group = [line]
      while (!/<\/pre>/.test(lines[i]) && i + 1 < lines.length) group.push(lines[++i])
      out.push({ type: 'text', lines: group })
      continue
    }
    const group = [line]
    while (i + 1 < lines.length && lines[i + 1].trim() && !/^#{2,3} |^:::/.test(lines[i + 1])) group.push(lines[++i])
    out.push({ type: 'text', lines: group })
  }
  return out
}

/** Splits a fence body into items, each starting with "### Title". */
function items(body) {
  const list = []
  for (const line of body) {
    const h = line.match(/^### (.+)$/)
    if (h) list.push({ title: h[1], body: [] })
    else if (list.length) list[list.length - 1].body.push(line)
  }
  return list
}

function textBlock(lines, prefix) {
  const first = lines[0]
  if (/^</.test(first.trim())) return raw(lines.join('\n'), prefix)
  if (/^\|/.test(first)) {
    const rows = lines.filter((l) => !/^\|\s*:?-{3,}/.test(l)).map((l) => l.replace(/^\||\|\s*$/g, '').split('|').map((c) => inline(c.trim(), prefix)))
    const [head, ...body] = rows
    return `<div class="table-wrap"><table class="compare">\n<thead><tr>${head.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead>\n<tbody>\n${body.map((r) => `<tr>${r.map((c, j) => (j === 0 ? `<th scope="row">${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('\n')}\n</tbody></table></div>`
  }
  if (/^- /.test(first)) return `<ul>\n${lines.map((l) => `<li>${inline(l.replace(/^- /, ''), prefix)}</li>`).join('\n')}\n</ul>`
  if (/^\d+\. /.test(first)) return `<ol>\n${lines.map((l) => `<li>${inline(l.replace(/^\d+\. /, ''), prefix)}</li>`).join('\n')}\n</ol>`
  return `<p>${inline(lines.join(' '), prefix)}</p>`
}

/** Renders Markdown with no sections (used inside fences). */
function flow(lines, prefix) {
  return blocks(lines).map((b) => {
    if (b.type === 'heading') return `<h3>${inline(b.line.replace(/^#+ /, ''), prefix)}</h3>`
    if (b.type === 'fence') return fenceBlock(b, prefix)
    return textBlock(b.lines, prefix)
  }).join('\n')
}

function fenceBlock({ name, body }, prefix) {
  if (name === 'note') return `<aside class="note">\n${flow(body, prefix)}\n</aside>`
  const list = items(body)
  if (name === 'steps') {
    return `<ol class="how-steps">\n${list.map((it, i) => `<li><span class="how-num" aria-hidden="true">${i + 1}</span><h3>${inline(it.title, prefix)}</h3>\n${flow(it.body, prefix)}</li>`).join('\n')}\n</ol>`
  }
  if (name === 'cards') {
    return `<div class="band-grid">\n${list.map((it) => `<div class="band-card"><h3>${inline(it.title, prefix)}</h3>\n${flow(it.body, prefix)}</div>`).join('\n')}\n</div>`
  }
  if (name === 'faq') {
    return `<div class="faq">\n${list.map((it) => `<details class="t-acc">
  <summary>${inline(it.title, prefix)}</summary>
  <div class="t-acc-panel"><div class="t-acc-panel-inner"><div class="answer">${flow(it.body, prefix)}</div></div></div>
</details>`).join('\n')}\n</div>`
  }
  throw new Error(`Unknown block :::${name}`)
}

/**
 * Renders a page body. Returns { html, toc, faqs } where toc lists the H2s ({ id, text }) and faqs the
 * questions and plain-text answers of every :::faq block. With { flat: true } (articles), H2s stay in
 * one column instead of each starting a page section.
 */
export function render(md, { prefix = '', flat = false } = {}) {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const toc = [], faqs = []
  const html = []
  let open = false, n = 0
  for (const b of blocks(lines)) {
    if (b.type === 'heading' && b.line.startsWith('## ')) {
      if (open) html.push('</div></div>\n</section>')
      const m = b.line.match(/^## (.+?)(?:\s*\{#([\w-]+)\})?\s*$/)
      const text = m[1], id = m[2] || slugify(text)
      toc.push({ id, text: inline(text, prefix) })
      if (flat) { html.push(`<h2 id="${id}">${inline(text, prefix)}</h2>`); continue }
      html.push(`<section class="section${n++ % 2 ? ' section-alt' : ''}" aria-labelledby="${id}">\n<div class="container"><div class="longform">\n<h2 id="${id}">${inline(text, prefix)}</h2>`)
      open = true
      continue
    }
    if (b.type === 'heading') html.push(`<h3>${inline(b.line.replace(/^### /, ''), prefix)}</h3>`)
    else if (b.type === 'fence') {
      if (b.name === 'faq') for (const it of items(b.body)) faqs.push({ q: it.title, a: it.body.join(' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*`]/g, '').trim() })
      html.push(fenceBlock(b, prefix))
    } else html.push(textBlock(b.lines, prefix))
  }
  if (open) html.push('</div></div>\n</section>')
  return { html: html.join('\n'), toc, faqs }
}

// Values may be wrapped in quotes (needed when they contain ": "), which are removed.
const unquote = (v) => v.trim().replace(/^"(.*)"$/, "$1")

/** Reads "--- key: value / key: [- items] ---" front matter. */
export function frontMatter(src) {
  const m = src.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?/)
  if (!m) return { data: {}, body: src }
  const data = {}
  let key = null
  for (const line of m[1].split('\n')) {
    const item = line.match(/^\s+- (.*)$/)
    if (item && key) { (data[key] = Array.isArray(data[key]) ? data[key] : []).push(unquote(item[1])); continue }
    const kv = line.match(/^([\w-]+):\s*(.*)$/)
    if (kv) { key = kv[1]; data[key] = unquote(kv[2]) }
  }
  return { data, body: src.slice(m[0].length) }
}
