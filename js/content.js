/*
 * Tattva Gurukul: site settings. Edit the values marked TODO.
 *
 * Every page reads this file. Anything left empty ('' or null) is simply not used:
 *   · fees.html asks for fees on WhatsApp, with "From …" only where a starting fee is set (prices are never made up);
 *   · an empty text below (platform, minimum age, curriculum, policies) hides that line
 *     or question entirely: visitors never see a blank or a "TODO".
 *   · an empty Formspree endpoint hides the form on book.html (WhatsApp stays);
 *   · an empty social link keeps the link written in the HTML.
 *
 * The HTML files also carry plain links and the domain (for visitors without JavaScript and for
 * search engines). After editing this file, run once:   node tools/apply-config.mjs
 * It copies siteUrl, the WhatsApp number and the links from here into every page. (See README.)
 */

export const CONFIG = {
  // TODO: your real domain, no trailing slash. Used in canonical/Open Graph tags, sitemap.xml and robots.txt
  // after you run `node tools/apply-config.mjs` (see README).
  siteUrl: 'https://tattvagurukul.github.io',

  // TODO: your WhatsApp number with country code, digits only (no +, spaces or dashes), e.g. '919876543210'.
  whatsappNumber: '919891202789',
  // How the number is written where it is shown as text (footer, book page).
  whatsappDisplay: '+91 98912 02789',

  // The message a parent's WhatsApp opens with. "Subject: __" and "Format: __" are filled in when known.
  whatsappText: "Hi! I'd like to book a free demo class at Tattva Gurukul. Child's grade: __ , Subject: __ , Format: __ , Country: __",
  // The message behind "Ask fees on WhatsApp" on fees.html. "Format __" is filled in from the format switch.
  whatsappFeesText: "Hi, could you share the fees for Grade __, Subject __, Format __?",

  links: {
    instagram: 'https://www.instagram.com/tattva.gurukul/',
    youtube: '',   // TODO: The Frontiers channel URL, e.g. 'https://www.youtube.com/@your-channel'
    email: '',     // TODO: e.g. 'hello@your-domain.com'
  },

  // Optional starting fee per class, per class format and currency, as plain numbers: shown on fees.html as
  // "From ₹… / class". oneOnOne: one-on-one classes. group: small groups of up to 4 (the fee per child).
  // Leave null and the fees card simply asks parents to get their fees on WhatsApp (prices are never made up).
  prices: {
    oneOnOne: { from: { INR: null, USD: null, CAD: null, GBP: null, AED: null, AUD: null } },
    group:    { from: { INR: null, USD: null, CAD: null, GBP: null, AED: null, AUD: null } },
  },
  defaultFormat: 'oneOnOne', // 'oneOnOne' or 'group'
  defaultCurrency: 'INR', // 'INR', 'USD', 'CAD', 'GBP', 'AED' or 'AUD'

  // ---- Shown on the pages only once filled in. An empty value hides its line or question. ----

  // courses.html, "How classes work". Examples: 'Google Meet. We send the link before each class.' / 'From age 6 (Grade 1).'
  platform: 'Zoom or Google Meet, whichever the family finds easier.',
  minAge: '',   // TODO

  // courses.html, one line under each subject ("How classes run"). The home page course cards repeat these lines
  // in index.html: change both together.
  curriculum: {
    maths: 'Aligned to US Common Core, UK National Curriculum and IB.',
    coding: "Project-based, at your child's level.",
    ai: "Project-based, at your child's level.",
  },

  // fees.html, "Policies for parents". Each question shows once its answer is written; the group shows once any is.
  policies: {
    reschedule: '',    // TODO: how much notice parents need to give, and how to ask
    cancellations: '', // TODO: cancellations, missed classes and refunds
    parentsSitIn: '',  // TODO: whether parents can watch, and how
    recordings: '',    // TODO: whether classes are recorded, who can see recordings, and for how long
  },
  // Set to 'never' only if classes are never recorded: the home stats bar then says "Live classes / never recorded"
  // (otherwise "Live classes / interactive"). Keep it in line with the recordings answer above.
  recordingPolicy: '',


  // Parent reviews on the home page. The section stays hidden while this list is empty.
  // Only real reviews, with the parent's permission. Example:
  //   { quote: 'My daughter now enjoys maths.', name: 'Priya S.', detail: 'Parent, Grade 4 · Bengaluru' },
  reviews: [],

  // Student projects on the courses page. The section stays hidden while this list is empty.
  // image: a file in assets/img/projects/ (about 800×600). Example:
  //   { title: 'Space dodge game', grade: 'Grade 6', image: 'assets/img/projects/space-dodge.jpg', line: 'A Scratch game with levels and a score.' },
  projects: [],

  // TODO: your Formspree form endpoint, e.g. 'https://formspree.io/f/abcdwxyz'. Empty hides the form.
  formspreeEndpoint: '',

  // Visitor counts with GoatCounter (free, no cookies, no personal data). Make an account at goatcounter.com,
  // then put your code here: 'tattvagurukul' for tattvagurukul.goatcounter.com. Empty turns counting off.
  // It counts page views and a few clicks as events (see js/analytics.js), and privacy.html then mentions it.
  analyticsId: 'tattvagurukul',

  // Search engine ownership checks. Google Search Console ("HTML tag" method) and Bing Webmaster Tools each
  // give a code; put only the code here (the content="…" part). The build then adds the meta tag to the home
  // page. REPLACE_ME or empty adds nothing.
  googleSiteVerification: 'REPLACE_ME',
  bingSiteVerification: 'REPLACE_ME',

  // IndexNow (Bing, Yandex and others): tells search engines a page changed. The key is public by design; the
  // file <key>.txt at the site root proves the site is yours. Send changed pages with: node tools/indexnow.mjs
  indexNowKey: 'c5ca6de48e9d11c18b3dc1e32beaf26a',
}
