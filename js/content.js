/*
 * Tattva Gurukul: site settings. Edit the values marked TODO.
 *
 * Every page reads this file. Anything left empty ('' or null) is simply not used:
 *   · if a class format has no prices, fees.html shows one "Ask fees on WhatsApp" card (prices are never made up);
 *   · an empty text below (platform, minimum age, curriculum, policies, founder photo) hides that line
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
  siteUrl: 'https://personalmanager-abhinav.github.io/tattva-gurukul',

  // TODO: your WhatsApp number with country code, digits only (no +, spaces or dashes), e.g. '919876543210'.
  whatsappNumber: '919891202789',
  // How the number is written where it is shown as text (footer, book page).
  whatsappDisplay: '+91 98912 02789',

  // The message a parent's WhatsApp opens with. "Subject: __" and "Format: __" are filled in when known.
  whatsappText: "Hi! I'd like to book a free demo class at Tattva Gurukul. Child's grade: __ , Subject: __ , Format: __ , Country: __",
  // The message behind "Ask fees on WhatsApp" on fees.html. "Format __" is filled in from the format switch.
  whatsappFeesText: "Hi, could you share the fees for Grade __, Subject __, Format __?",

  links: {
    instagram: '', // TODO: e.g. 'https://www.instagram.com/your-handle/'
    youtube: '',   // TODO: The Frontiers channel URL, e.g. 'https://www.youtube.com/@your-channel'
    email: '',     // TODO: e.g. 'hello@your-domain.com'
  },

  // TODO: fees as plain numbers, per class format, plan and currency. Leave null to show "Ask for fees".
  // oneOnOne: one-on-one classes. group: small groups of up to 4 kids (the fee per child).
  // starter and regular are per month; course is for the whole 8-week course.
  // from: an optional starting fee per month, shown as "From ₹…" while the plan prices are empty.
  // While a format has no plan prices, fees.html shows one card that asks for fees on WhatsApp.
  prices: {
    oneOnOne: {
      from:    { INR: null, USD: null, CAD: null },
      starter: { INR: null, USD: null, CAD: null },
      regular: { INR: null, USD: null, CAD: null },
      course:  { INR: null, USD: null, CAD: null },
    },
    group: {
      from:    { INR: null, USD: null, CAD: null },
      starter: { INR: null, USD: null, CAD: null },
      regular: { INR: null, USD: null, CAD: null },
      course:  { INR: null, USD: null, CAD: null },
    },
  },
  defaultFormat: 'oneOnOne', // 'oneOnOne' or 'group'
  defaultCurrency: 'INR', // 'INR', 'USD' or 'CAD'

  // ---- Shown on the pages only once filled in. An empty value hides its line or question. ----

  // courses.html, "How classes work". Examples: 'Google Meet. We send the link before each class.' / 'From age 6 (Grade 1).'
  platform: '', // TODO
  minAge: '',   // TODO

  // courses.html, one line under each subject. Suggested, once you have checked it for that subject:
  //   'Aligned with CBSE / ICSE / state boards, Common Core and Canadian provincial curricula.'
  curriculum: {
    maths: '',  // TODO
    coding: '', // TODO
    ai: '',     // TODO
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

  // A square photo of the founder, e.g. 'assets/img/founder.jpg' (at least 240×240). Shown round on about.html
  // (120 px) and as a small avatar on the home page (56 px). Empty hides both.
  founderPhoto: '',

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
  // It counts page views and WhatsApp clicks (as events), and privacy.html then mentions it.
  analyticsId: '',
}
