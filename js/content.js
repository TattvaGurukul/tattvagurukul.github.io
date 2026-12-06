/*
 * Tattva Gurukul: site settings. Edit the values marked TODO.
 *
 * Every page reads this file. Anything left empty ('' or null) is simply not used:
 *   · a price that is null shows "Ask for fees" (prices are never made up);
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
  siteUrl: 'https://personalmanager-abhinav.github.io/tattva-gurukul',

  // TODO: your WhatsApp number with country code, digits only (no +, spaces or dashes), e.g. '919876543210'.
  whatsappNumber: '919891202789',

  // The message a parent's WhatsApp opens with. "Subject: __" and "Format: __" are filled in when known.
  whatsappText: "Hi! I'd like to book a free demo class at Tattva Gurukul. Child's grade: __ , Subject: __ , Format: __ , Country: __",

  links: {
    instagram: '', // TODO: e.g. 'https://www.instagram.com/your-handle/'
    youtube: '',   // TODO: The Frontiers channel URL, e.g. 'https://www.youtube.com/@your-channel'
    email: '',     // TODO: e.g. 'hello@your-domain.com'
  },

  // TODO: fees as plain numbers, per class format, plan and currency. Leave null to show "Ask for fees".
  // oneOnOne: one-on-one classes. group: small groups of up to 4 kids (the fee per child).
  // starter and regular are per month; course is for the whole 8-week course.
  prices: {
    oneOnOne: {
      starter: { INR: null, USD: null, CAD: null },
      regular: { INR: null, USD: null, CAD: null },
      course:  { INR: null, USD: null, CAD: null },
    },
    group: {
      starter: { INR: null, USD: null, CAD: null },
      regular: { INR: null, USD: null, CAD: null },
      course:  { INR: null, USD: null, CAD: null },
    },
  },
  defaultFormat: 'oneOnOne', // 'oneOnOne' or 'group'
  defaultCurrency: 'INR', // 'INR', 'USD' or 'CAD'

  // TODO: your Formspree form endpoint, e.g. 'https://formspree.io/f/abcdwxyz'. Empty hides the form.
  formspreeEndpoint: '',
}
