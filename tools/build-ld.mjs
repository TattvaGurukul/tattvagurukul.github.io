#!/usr/bin/env node
/*
 * Structured data (JSON-LD) for the hand-written pages: index, about, courses, fees, book, privacy.
 * Run by tools/build.mjs after apply-config. The generated pages (landing pages, guides) make their own.
 *
 *   node tools/build-ld.mjs
 *
 * Each page gets one <script type="application/ld+json"> with an @graph, replacing whatever was there.
 * - Names, links and contact details come from js/content.js (CONFIG), so they follow the settings.
 * - FAQ data is read from the page's own visible questions (<details class="t-acc">), skipping hidden ones,
 *   so it always matches what visitors see.
 * - The organization, website and founder have fixed @ids (site/#organization, /#website, /#founder) that
 *   the landing pages and guides point to.
 *
 * Only facts that are on the site go here. No reviews, ratings, prices or address (online only).
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { root, CONFIG, site, COUNTRIES, breadcrumbLd } from './lib/site.mjs'

export const ORG = `${site}/#organization`
export const WEBSITE = `${site}/#website`
export const FOUNDER = `${site}/#founder`
const home = `${site}/`
// References to nodes described on another page carry their type, name and URL, so each page validates alone.
const orgRef = { '@type': 'EducationalOrganization', '@id': ORG, name: 'Tattva Gurukul', url: `${site}/` }
const siteRef = { '@type': 'WebSite', '@id': WEBSITE, name: 'Tattva Gurukul', url: `${site}/` }

const decode = (s) => String(s)
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim()

const areaServed = Object.values(COUNTRIES).map((name) => ({ '@type': 'Country', name }))
const links = CONFIG.links || {}
const sameAs = [links.instagram, links.youtube].filter(Boolean)
const wa = CONFIG.whatsappNumber ? `https://wa.me/${CONFIG.whatsappNumber}` : null

const founder = {
  '@type': 'Person',
  '@id': FOUNDER,
  name: 'Abhinav',
  jobTitle: 'Founder',
  description: 'PhD researcher in Artificial Intelligence, with industry R&D experience and 2 years of teaching children.',
  url: `${site}/about.html`,
  worksFor: orgRef,
  knowsAbout: ['Mathematics', 'Computer programming', 'Artificial intelligence'],
}

const organization = {
  '@type': 'EducationalOrganization',
  '@id': ORG,
  name: 'Tattva Gurukul',
  url: home,
  logo: { '@type': 'ImageObject', url: `${site}/assets/brand/logo-main.png`, width: 512, height: 512 },
  image: `${site}/assets/img/og-image.jpg`,
  description: 'Live online math, coding and AI classes for kids in Grades 1–10, one-on-one or in small groups of up to 4. Aligned to US Common Core, the UK National Curriculum and IB. Free demo class.',
  ...(sameAs.length ? { sameAs } : {}),
  ...(links.email ? { email: links.email } : {}),
  ...(CONFIG.whatsappDisplay || wa ? {
    contactPoint: [{
      '@type': 'ContactPoint',
      contactType: 'customer service',
      ...(CONFIG.whatsappDisplay ? { telephone: CONFIG.whatsappDisplay.replace(/\s+/g, '-') } : {}),
      ...(wa ? { url: wa } : {}),
      ...(links.email ? { email: links.email } : {}),
      availableLanguage: ['English', 'Hindi'],
      areaServed,
    }],
  } : {}),
  areaServed,
  founder: { '@id': FOUNDER },
  knowsAbout: ['Mathematics', 'Computer programming', 'Artificial intelligence'],
}

const website = {
  '@type': 'WebSite',
  '@id': WEBSITE,
  url: home,
  name: 'Tattva Gurukul',
  inLanguage: 'en',
  publisher: orgRef,
}

// The page itself: type, name and description from its own <title> and meta description.
function webPage(html, file, type = 'WebPage', extra = {}) {
  const url = file === 'index.html' ? home : `${site}/${file}`
  const name = decode((html.match(/<title>([\s\S]*?)<\/title>/) || [, ''])[1])
  const description = decode((html.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1])
  return { '@type': type, '@id': `${url}#webpage`, url, name, description, inLanguage: 'en', isPartOf: siteRef, ...extra }
}

function faqFrom(html) {
  const items = [...html.matchAll(/<details class="t-acc"([^>]*)>([\s\S]*?)<\/details>/g)]
    .filter(([, attrs]) => !/\bhidden\b/.test(attrs))
    .map(([, , inner]) => ({
      q: decode((inner.match(/<summary>([\s\S]*?)<\/summary>/) || [, ''])[1]),
      a: decode(inner.replace(/<summary>[\s\S]*?<\/summary>/, '')),
    }))
    .filter((f) => f.q && f.a)
  return items.length ? [{
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }] : []
}

const crumbs = (name, file) => ({ ...breadcrumbLd([['Home', home], [name, `${site}/${file}`]]), '@id': `${site}/${file}#breadcrumb` })

function course(id, name, serviceType, description, url) {
  return {
    '@type': 'Service', '@id': `${site}/courses.html#${id}`, name, serviceType, description,
    url, provider: orgRef, areaServed,
    audience: { '@type': 'EducationalAudience', educationalRole: 'student' },
  }
}

const PAGES = {
  'index.html': (html, f) => [
    organization, website, founder,
    webPage(html, f, 'WebPage', { about: orgRef, primaryImageOfPage: { '@type': 'ImageObject', url: `${site}/assets/img/og-image.jpg` } }),
    ...faqFrom(html),
  ],
  'about.html': (html, f) => [
    webPage(html, f, 'AboutPage', { about: orgRef, mainEntity: orgRef, breadcrumb: { '@id': `${site}/${f}#breadcrumb` } }),
    founder,
    crumbs('About', f),
  ],
  'courses.html': (html, f) => [
    webPage(html, f, 'WebPage', { breadcrumb: { '@id': `${site}/${f}#breadcrumb` }, mainEntity: { '@id': `${site}/courses.html#courses` } }),
    {
      '@type': 'ItemList', '@id': `${site}/courses.html#courses`, name: 'Math, coding and AI courses for kids',
      itemListElement: [
        course('maths', 'Math classes for kids, Grades 1–10', 'Math tutoring', 'Live online math classes for Grades 1–10, aligned to US Common Core, the UK National Curriculum or IB. One-on-one or small groups of up to 4.', `${site}/courses.html#maths`),
        course('coding', 'Coding classes for kids, Grades 3–10', 'Coding classes', 'Live, project-based coding classes in Scratch and Python for Grades 3–10. One-on-one or small groups of up to 4.', `${site}/courses.html#coding`),
        course('ai', 'AI classes for kids, Grades 5–10', 'Artificial intelligence classes', 'Live, project-based classes on how AI works and how to use it wisely, for Grades 5–10. One-on-one or small groups of up to 4.', `${site}/courses.html#ai`),
      ].map((item, i) => ({ '@type': 'ListItem', position: i + 1, item })),
    },
    crumbs('Courses', f),
  ],
  'fees.html': (html, f) => [webPage(html, f, 'WebPage', { breadcrumb: { '@id': `${site}/${f}#breadcrumb` } }), ...faqFrom(html), crumbs('Fees', f)],
  'book.html': (html, f) => [webPage(html, f, 'ContactPage', { about: orgRef, breadcrumb: { '@id': `${site}/${f}#breadcrumb` } }), crumbs('Book a free demo', f)],
  'privacy.html': (html, f) => [webPage(html, f, 'WebPage', { breadcrumb: { '@id': `${site}/${f}#breadcrumb` } }), crumbs('Privacy', f)],
}

const LD = /\n?<script type="application\/ld\+json">[\s\S]*?<\/script>/g
for (const [file, build] of Object.entries(PAGES)) {
  const path = join(root, file)
  const html = readFileSync(path, 'utf8')
  const graph = build(html, file)
  const block = `\n<script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2)}\n</script>`
  const stripped = html.replace(LD, '')
  const out = stripped.replace(/\n<\/head>/, `${block}\n</head>`)
  if (out === stripped) throw new Error(`${file}: no </head> found`)
  if (out !== html) writeFileSync(path, out)
  console.log(`ld: ${file} (${graph.map((n) => n['@type']).join(', ')})`)
}
