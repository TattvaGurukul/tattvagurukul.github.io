#!/usr/bin/env node
/*
 * css/styles.css (the file you edit) → css/styles.min.css (the file pages load). Run by tools/build.mjs.
 *
 *   node tools/minify-css.mjs
 *
 * A careful minifier with no packages: it removes comments and extra whitespace and never touches the
 * inside of strings ("…" or '…') or url(…). Spaces that change meaning are kept: the descendant combinator
 * (".a .b", "a :hover") and the spaces inside calc() around + and -.
 * After changing styles.css, also bump ?v= in the pages' <link> so browsers fetch the new file.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(root, 'css/styles.css'), 'utf8')

// 1. Split into protected pieces (strings, url(...)) and plain CSS; drop comments from the plain parts.
const parts = []
let i = 0, buf = ''
while (i < src.length) {
  const c = src[i]
  if (c === '/' && src[i + 1] === '*') { const end = src.indexOf('*/', i + 2); i = end < 0 ? src.length : end + 2; buf += ' '; continue }
  if (c === '"' || c === "'") {
    let j = i + 1
    while (j < src.length && src[j] !== c) j += src[j] === '\\' ? 2 : 1
    parts.push(buf, { keep: src.slice(i, j + 1) }); buf = ''; i = j + 1; continue
  }
  if (/^url\(/i.test(src.slice(i, i + 4)) && !/["']/.test(src.slice(i + 4).trimStart()[0])) {
    const j = src.indexOf(')', i)
    parts.push(buf, { keep: src.slice(i, j + 1) }); buf = ''; i = j + 1; continue
  }
  buf += c; i++
}
parts.push(buf)

// 2. Squeeze whitespace in the plain parts.
const squeeze = (s) => s
  .replace(/\s+/g, ' ')
  .replace(/\s*([{};,>~])\s*/g, '$1') // around block and list punctuation and the child/sibling combinators
  .replace(/:\s+/g, ':')              // after a colon ("a :hover" keeps the space before it)
  .replace(/\(\s+/g, '(').replace(/\s+\)/g, ')')
  .replace(/;}/g, '}')

let out = parts.map((p) => (typeof p === 'string' ? squeeze(p) : p.keep)).join('').trim()
// A space is needed between "and" and "(" in media queries, which squeeze kept; "+" combinators keep theirs.
writeFileSync(join(root, 'css/styles.min.css'), out + '\n')
const kb = (n) => (n / 1024).toFixed(1) + ' KiB'
console.log(`css/styles.min.css: ${kb(Buffer.byteLength(out))} (from ${kb(Buffer.byteLength(src))})`)
