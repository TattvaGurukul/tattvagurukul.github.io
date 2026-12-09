# Keyword map: tattvagurukul.github.io

One primary keyword per page, so pages never compete with each other for the same search. Secondary
keywords are covered where they fit naturally (headings, FAQs, examples), never repeated for their own sake.
Written for parents first; the keyword follows the page, not the other way round.

**Where the primary keyword goes on each page:** `<title>`, H1, the first 100 words, one H2, the meta
description, the URL (new pages only) and image alt text where an image is relevant.
Spelling: "math" everywhere except the UK page, which uses "maths".

Intent: **C** commercial (comparing tutors), **T** transactional (ready to book), **I** informational
(a question), **N** navigational (looking for us).

## 1. Existing pages

| Page | Primary keyword | Secondary keywords | Intent | Target |
|---|---|---|---|---|
| `/` (home) | online math, coding and AI classes for kids | live online classes Grades 1–10 · 1-on-1 online tutoring for kids · small group online classes · Common Core, UK and IB math · weekly progress updates for parents | C | US first; UK, CA, AE, AU, IN |
| `/courses.html` | math, coding and AI courses for kids | online math course Grades 1–10 · Scratch and Python classes · AI course for kids · what kids learn by grade · how online classes work | C | US first; all |
| `/fees.html` | online tutoring fees for kids | how much does an online math tutor cost · free demo class · one-on-one vs group tutoring cost · how to pay for online tuition | C / T | US, UK, all |
| `/about.html` | Tattva Gurukul founder (brand) | AI researcher tutor · PhD researcher in AI teaching kids · gurukul teaching method · online school for kids | N | all |
| `/book.html` | free online demo class for kids | free trial math class · free trial coding class for kids · book a demo class on WhatsApp | T | all |
| `/privacy.html` | Tattva Gurukul privacy policy (brand) | none | N | all |

## 2. Landing pages (Phase 3)

| URL | Primary keyword | Secondary keywords | Intent | Target |
|---|---|---|---|---|
| `/online-math-tutor/` | online math tutor for kids | Common Core math tutor online · 1-on-1 online math tutor · math tutor Grades 1–10 · elementary math tutoring online · middle school math tutor online · pre-algebra and algebra 1 tutor online · catch-up math tutoring · word problems and fractions help · math confidence | C | US |
| `/maths-tutor-uk/` | online maths tutor UK | KS1, KS2, KS3 maths tutor online · Year 2 to Year 11 maths tutor · 1-to-1 online maths tuition UK · National Curriculum maths tutor · primary and secondary maths tutor online · maths catch-up tuition | C | UK |
| `/ib-math-tutor/` | IB math tutor online | IB PYP math tutor · IB MYP math tutor · MYP 1–5 math help · international school math tutor online · IB math homework help · online IB tuition for expat kids | C | AE, US, IN, international |
| `/coding-classes-for-kids/` | coding classes for kids online | Scratch classes for kids · Python for kids online · coding for 8 to 12 year olds · 1-on-1 coding tutor for kids · game making for kids · beginner coding classes | C | US first; all |
| `/ai-classes-for-kids/` | AI classes for kids online | artificial intelligence course for kids · AI literacy for students · machine learning projects for kids · responsible AI use for students · teach kids how AI works | C | US first; all |
| `/online-tutoring-for-indian-families-abroad/` | online tutoring for Indian families abroad | Indian tutor for NRI kids · online tuition for Indian kids in the USA · Indian maths tutor for kids in the UK · Indian tutor for kids in UAE · online tuition for Indian students in Canada and Australia | C | US, UK, AE, CA, AU (diaspora) |

**Rules that keep these pages from competing with each other or the home page:**
- The home page targets the *whole* offer (math + coding + AI). `/online-math-tutor/` owns "online math
  tutor".
- `/maths-tutor-uk/` is written for UK year groups and UK spelling, not as a copy of the US page.
- `/online-tutoring-for-indian-families-abroad/` is one page for all countries, with no per-country or
  per-city clone pages.

> **How these pages are found.** The six landing pages, the `/learn/` hub and the guides are for search
> engines. The original pages (home, courses, fees, about, book, privacy, 404) don't link to them, so visitors
> to the main site see it as it was. They are discovered only through `sitemap.xml` and Google Search Console
> / Bing Webmaster Tools. The new pages link to each other and to the original pages. Never add a link from an
> original page to a new page: `node tools/check-original-links.mjs` checks this.

## 3. Guides in /learn/ (Phase 4, live)

| URL | Guide | Primary keyword | Cluster | Links to |
|---|---|---|---|---|
| `/learn/memorizing-vs-understanding-math/` | 3 signs your child memorizes math but doesn't understand it | child memorizes math (signs my child needs a math tutor) | G / A | online-math-tutor, maths-tutor-uk, book |
| `/learn/why-common-core-math-looks-different/` | Why Common Core math looks different (47 + 38 solved three ways) | why Common Core math looks different | G / A | online-math-tutor, maths-tutor-uk, ib-math-tutor, book |
| `/learn/teach-fractions-at-home/` | How to teach fractions at home (the roti method) | how to teach fractions at home | G / A | online-math-tutor, maths-tutor-uk, book |
| `/learn/should-my-child-learn-coding/` | Should my child learn coding? An honest answer by age | should my child learn coding | G / E | coding-classes-for-kids, ai-classes-for-kids, book |
| `/learn/scratch-vs-python-for-kids/` | Scratch or Python first? A parent's guide by age | Scratch vs Python for kids | G / E | coding-classes-for-kids, book |
| `/learn/chatgpt-for-homework/` | Your child uses ChatGPT for homework: the one check that matters | ChatGPT for homework | G / F | ai-classes-for-kids, book |
| `/learn/free-demo-class/` | What happens in a free demo class (and how to judge any tutor) | free demo class | G | book, fees |
| `/learn/mental-math-tricks-for-kids/` | Mental math tricks kids love (and why they work) | mental math tricks for kids | G / A | online-math-tutor, book |
| `/learn/where-does-pi-come-from/` | Where does π come from? A story for curious kids (and parents) | where does pi come from | G / A | online-math-tutor, ib-math-tutor, book |
| `/learn/choose-an-online-tutor/` | How to choose an online tutor: a parent's checklist | how to choose an online tutor | G | all landing pages, fees, book |

The hub `/learn/` targets "guides for parents: math, coding and AI". Every guide also links to two or three
other guides. ("Links to" means links from the guide; nothing on the original pages links back.) `tools/check-keywords.mjs` checks each guide's keyword in the title, H1, first 100 words, an H2,
the description and the URL. ("π" is the topic of its guide, so its density warning is expected.)

## 4. Not used until Abhinav confirms the service

These clusters came from the brief, but no page uses them until the service is confirmed. Using them would
promise something we don't offer.

| Keywords | Why parked |
|---|---|
| GCSE, Edexcel/AQA/OCR, Year 6 SATs, 11 plus, grammar school entrance, multiplication tables check | Named exams: you confirmed "school test and exam prep" only, no named exams |
| IB MYP eAssessment prep, "bridge to IB DP" | Named exam preparation |
| SAT, AP | Named exams (also outside Grades 1–10) |
| Vedic maths, abacus | Not part of the confirmed offer |
| Singapore math (as a service) | Not offered; a comparison guide could mention it later |
| Roblox (Lua), Minecraft, HTML/CSS/JavaScript, MIT App Inventor, C++, Java | Only Scratch and Python are confirmed |
| ScratchJr, "coding for 6 year olds" | Coding starts at Grade 3 |
| "certified" math/IB tutor | Implies a certification we haven't confirmed |
| summer camp, bootcamp, coding club, daily homework help, weekend/evening batches | Formats and schedules not confirmed |
| "best", "#1", "affordable", "cheap" | Unverifiable claims, and fees aren't public |
| Indian maths tutor in Singapore | Singapore isn't in the confirmed country list |

## 5. Rules for every page

- Parents first. A keyword only goes where a parent would naturally read it.
- One H1 containing the primary keyword (or its natural plural/order), and at least one H2 that uses it.
- No keyword lists, no hidden text, no clone pages.
- Every claim must be true today: grades, subjects, syllabuses, Zoom or Google Meet, 45–60 minute
  classes, free demo, weekly WhatsApp updates, groups of up to 4.
