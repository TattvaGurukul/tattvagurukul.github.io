#!/usr/bin/env node
/*
 * Fails if a visitor could see the word "TODO" anywhere on the site.
 *
 *   node tools/check-todo.mjs        (run from the site folder; needs Node 18+, no packages)
 *
 * It checks:
 *   · every .html file: text and attribute values (alt, title, aria-label, meta content, links…),
 *     ignoring <!-- comments -->, <script> and <style>, which visitors don't see;
 *   · every text value in js/content.js (the comments there may say TODO; the values may not).
 * Exit code 0 when clean, 1 with a list of places when not.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const WORD = /TODO/
const found = []

// Blank out what visitors never see, keeping the line breaks so line numbers stay right.
const blank = (m) => m.replace(/[^\n]/g, ' ')

for (const file of readdirSync(root).filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(join(root, file), 'utf8')
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/<script\b[\s\S]*?<\/script>/gi, blank)
    .replace(/<style\b[\s\S]*?<\/style>/gi, blank)
  html.split('\n').forEach((line, i) => {
    if (WORD.test(line)) found.push(`${file}:${i + 1}  ${line.trim().slice(0, 120)}`)
  })
}

const source = readFileSync(join(root, 'js/content.js'), 'utf8')
const { CONFIG } = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(source))
;(function walk(value, path) {
  if (typeof value === 'string') { if (WORD.test(value)) found.push(`js/content.js  ${path} = ${JSON.stringify(value).slice(0, 100)}`) }
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) walk(v, path ? `${path}.${k}` : k)
})(CONFIG, '')

if (found.length) {
  console.error(`"TODO" is visible in ${found.length} place(s):\n  ` + found.join('\n  '))
  process.exit(1)
}
console.log('No visible "TODO" anywhere. ✓')
