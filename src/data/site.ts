/**
 * Site copy. Every visible sentence is taken verbatim from the inventory
 * (site-audit/content/pages/*.md); the id after each string is its inventory id.
 * Structural labels that the plan introduces (menu names, service codes) are marked “plan”.
 */

export const company = {
  name: 'TT Solutions', // home.u018
  legalName: 'TT Solutions Intl. LLC', // home.u123
  tagline: ['Strategy', 'Delivery', 'Execution'] as const, // home.u019 “Strategy • Delivery • Execution”
  linkedin: 'https://linkedin.com/company/ttsolutionsintl', // home.u122
  phones: [
    { label: 'Los Angeles, CA, USA', display: '+1 (323) 688-8357', href: 'tel:+13236888357' }, // contact.u057
    { label: 'The Woodlands, TX, USA', display: '+1 (832) 953-5343', href: 'tel:+18329535343' }, // contact.u063
  ],
};

export type Service = {
  code: string; // plan §6.1: index number in menu order
  name: string; // header menu label (home.u005–u010)
  short: string; // footer label (home.u114–u119)
  href: string;
  oneLiner: string; // site-map one-line description (site-map.u034–u044)
};

export const services: Service[] = [
  { code: 'S—01', name: '0-to-1 Startup Execution', short: 'Startup Execution', href: '/services/startup-execution', oneLiner: 'Launch your startup with structured execution' },
  { code: 'S—02', name: 'Virtual CTO & IT Advisory', short: 'Virtual CTO', href: '/services/virtual-cto', oneLiner: 'Senior technical leadership on demand' },
  { code: 'S—03', name: 'Strategic Growth & Market Entry', short: 'Growth & Market', href: '/services/growth-market', oneLiner: 'Expand into new markets with confidence' },
  { code: 'S—04', name: 'Project Management Office (PMO)', short: 'PMO', href: '/services/pmo', oneLiner: 'Structured delivery and governance' },
  { code: 'S—05', name: 'Corporate Representation & Proxy', short: 'Corporate Proxy', href: '/services/corporate-proxy', oneLiner: 'Local representation for global companies' },
  { code: 'S—06', name: 'Digital Transformation & Sustainability', short: 'Transformation', href: '/services/transformation', oneLiner: 'Modernize operations and systems' },
];

/** Engagement formats shown in the Services panel (services.u122–u133, about FAQ) */
export const engagement = {
  title: 'Engagement Options', // services.u122
  items: [
    { name: 'Strategy Sprint', span: '1–2 weeks' }, // services.u124 / u125
    { name: 'Execution Support', span: '4–8+ weeks' }, // services.u127 / u128
    { name: 'Virtual CTO Add-on & Advisory', span: 'monthly cadence' }, // services.u130+u131 · about FAQ “Advisory support can run on a monthly cadence.”
  ],
};

/** Primary navigation (plan §6.2) */
export const nav = [
  { label: 'Services', href: '/services', panel: true },
  { label: 'How We Work', href: '/how-we-work' },
  { label: 'About', href: '/about' },
  { label: 'Insights', href: '/blog' },
  { label: 'Contact', href: '/contact' },
];

export const cta = {
  label: 'Request a consultation', // about.u020
  href: '/contact',
  assurance: 'A 30-minute discovery meeting to assess fit and outline options. No sales pitch, just clarity.', // about.u256
};

export const hero = {
  titleLines: ['Structured Delivery for', 'Growth and Transformation'], // home.u020
  lead: 'We help founders and SMEs plan, prioritize, and deliver with clear scope and measurable outcomes.', // home.u021
  primary: { label: 'Get Started', href: '/contact' }, // home.u022
  secondary: { label: 'Our Services', href: '/services' }, // home.u023 (now pointing at the catalogue, plan §8.1)
};

export const execution = {
  eyebrow: 'TT Solutions', // home.u025 (h2 “TT SOLUTIONS”)
  title: 'Built for execution', // home.u026
  body: [
    'We help founders and SMEs turn direction into delivered outcomes. From defining scope and priorities to aligning stakeholders and running delivery, we bring a lean, structured approach that keeps work moving and decisions clear.', // home.u027
    'You get senior ownership, a simple cadence, and practical support across product, operations, and growth, with trusted specialists added only when the scope requires it.', // home.u028
  ],
  signature: 'Senior-led, lean teams, clear reporting.', // home.u029
  link: { label: 'Learn More About Us', href: '/about' }, // home.u030
  columns: ['Scope', 'Decisions', 'Risks', 'Next steps'], // from “status, risks, decisions, and next steps” (services-transformation.u084)
  /** pain → resolution, both verbatim; `col` is the column the card settles into;
   *  `scene` names its generated visual pair in public/media/exec/ (problem and resolved state).
   *  `note` is what the reading column says while the card plays: a short title, then the problem the scattered
   *  picture shows (`problem`, with the verbatim pain phrase in it, split as [before, pain, after]); the gathered
   *  picture then brings the verbatim `fix` as its answer. Titles and the words around the pain are new copy:
   *  TASLAK (draft) until TT approves them. */
  cards: [
    { scene: '01-scope', col: 0, pain: 'scope creep', fix: 'We define scope, boundaries, and what “done” means.', mobile: true, // about.u105 → about.u034
      note: { title: 'Scope with edges', problem: ['When nothing marks the edges, the work keeps spreading: ', 'scope creep', '.'] } }, // TASLAK
    { scene: '02-visible', col: 0, pain: '“black box” delivery', fix: 'Scope and decisions stay visible', mobile: false, // services-virtual-cto.u055 → about.u050
      note: { title: 'Delivery you can see into', problem: ['With ', '“black box” delivery', ' you see the box, never the work inside it.'] } }, // TASLAK
    { scene: '03-log', col: 1, pain: 'decisions are not documented', fix: 'Decision log kept up to date', mobile: true, // about.u043 → about.u209
      note: { title: 'Every decision on file', problem: ['When ', 'decisions are not documented', ', the same questions keep coming back.'] } }, // TASLAK
    { scene: '04-owner', col: 1, pain: 'ownership is fragmented', fix: 'Every outcome has a clear owner.', mobile: true, // about.u043 → about.u167
      note: { title: 'A name on every piece', problem: ['When ', 'ownership is fragmented', ', work waits for someone to pick it up.'] } }, // TASLAK
    { scene: '05-report', col: 2, pain: 'chasing updates', fix: 'Weekly status report with risks and blockers', mobile: true, // services-pmo.u029 → about.u207
      // problem: verbatim from services-pmo.u029 (“…and leaders end up chasing updates instead of making decisions.”), first letter capitalised
      note: { title: 'One rhythm, one report', problem: ['Leaders end up ', 'chasing updates', ' instead of making decisions.'] } }, // TASLAK: title only
    { scene: '06-visible-risks', col: 2, pain: 'Deadlines slip', fix: 'No surprises. Progress and risks are always visible.', mobile: true, // services-pmo.u029 → about.u170
      note: { title: 'Risks in plain sight', problem: ['', 'Deadlines slip', ' when trouble only shows at the end.'] } }, // TASLAK
    { scene: '07-priorities', col: 3, pain: 'priorities are unclear', fix: 'Weekly plan and priorities', mobile: true, // about.u043 → about.u205
      note: { title: 'First things first', problem: ['When ', 'priorities are unclear', ', everything looks equally urgent.'] } }, // TASLAK
    { scene: '08-next-steps', col: 3, pain: 'missed milestones', fix: 'Clear owners and next steps for every item', mobile: false, // about.u191 → about.u211
      note: { title: 'Always a next step', problem: ['Work without a named next step drifts into ', 'missed milestones', '.'] } }, // TASLAK
  ],
};

/** Who We Help (TASARIM.md §8.3): the four audiences and their four signs, verbatim (home.u031–u069).
 *  `routes` is the reading of where each audience is sent among the six services (by code): a proposal made from
 *  the content, awaiting TT's approval (TASARIM.md §19, items 4 and 25: Corporate Representation & Proxy is named in
 *  no sign; it stands under SMEs & Growth Teams as a proposal). */
export const whoWeHelp = {
  title: 'Who We Help', // home.u031
  lead: [
    'We help founders and SMEs turn ideas into execution. We launch products, enter new markets, and modernize operations through a lean, structured delivery approach.', // home.u032
    'We focus on realistic scope and measurable outcomes. We work with a lean core team and bring in trusted, project-based specialists when needed.', // home.u033
  ],
  audiences: [
    {
      name: 'Founders & Startups', // home.u034
      signs: ['No technical co-founder or CTO', 'Need MVP or product launch', 'Building from zero to market-ready', 'Seeking investment or pilot customers'], // home.u036–u042
      routes: ['S—01', 'S—02'], // reading, awaiting TT (plan §8.3)
    },
    {
      name: 'Non-Technical Leaders', // home.u043
      signs: ['Need technical guidance & translation', 'Bridging business vision & tech reality', 'Making informed tech decisions', 'Virtual CTO or advisory support'], // home.u045–u051
      routes: ['S—02'], // reading, awaiting TT
    },
    {
      name: 'SMEs & Growth Teams', // home.u052
      signs: ['Expanding into new markets or regions', 'Scaling operations efficiently', 'Need strategic growth roadmap', 'Limited internal technical capacity'], // home.u054–u060
      routes: ['S—03', 'S—04', 'S—05'], // reading, awaiting TT (S—05: proposal, §19 item 25)
    },
    {
      name: 'Established Companies', // home.u061
      signs: ['Modernizing legacy systems', 'Digital transformation initiatives', 'Complex project delivery', 'Sustainability and compliance needs'], // home.u063–u069
      routes: ['S—06', 'S—04'], // reading, awaiting TT
    },
  ],
};

/** Our Services, the shelf (TASARIM.md §8.4): one compartment per service (data `services`), each with its object
 *  (scene/objects.ts) and its home card's sentence, verbatim (home.u074 … u089, in the services' order). The lead is
 *  the sentence the plan proposes in place of the generic one (§8.4; §19 item 3): the first sentence of the catalogue
 *  FAQ's answer to “How do you tailor your approach to different industries?”. */
export const shelf = {
  title: 'Our Services', // home.u070
  lead: 'We use the same structured delivery method, but adapt priorities based on your market, constraints, and operational reality.', // services FAQ (first sentence), proposed: §19 item 3
  objects: ['s01', 's02', 's03', 's04', 's05', 's06'], // in the services' order
  cards: [
    'Turning visionary ideas into investment-ready, operational business entities through strategic guidance and hands-on execution.', // home.u074
    'Bridging the gap between business vision and technical reality for non-technical founders and digitalizing enterprises.', // home.u077
    'Expanding your reach through data-driven market entry strategies and sustainable growth frameworks.', // home.u080
    'Ensuring complex projects are delivered on time, within budget, and according to institutional quality standards.', // home.u083
    'Professional representation of your business interests in global conferences, tenders, and high-stakes negotiations.', // home.u086
    'Modernizing business operations through digital innovation and alignment with global sustainability regulations.', // home.u089
  ],
  link: { label: 'View services', href: '/services' }, // about.u021 (“View services”, to the catalogue)
};

/** What You Get with TT (TASARIM.md §8.6): the sample weekly report itself (`weeklyReport`), with About's six benefits
 *  as notes on it (about.u098–u117, verbatim). `at` is the place on the report each note is tied to: a reading,
 *  awaiting TT (§19 item 23). In the order of their places on the report, top to bottom (their numbers on phones). */
export const whatYouGet = {
  title: 'What You Get with TT', // about.u098
  lead: 'Senior-led delivery with governance, visibility, and artifacts you keep.', // about.u099
  /** the report's week, without its year (“Week 4 · Q1 2025”, about.u119, is dated: plan §8.6, §19 item 15) */
  week: 'Week 4',
  notes: [
    { title: 'Execution with governance', text: 'Weekly reporting cadence for progress, risks, blockers, and next steps.', at: 'week', side: 'right' }, // about.u107, u108
    { title: 'Senior attention', text: 'Work directly with experienced leadership, not a junior delivery layer.', at: 'owner', side: 'left' }, // about.u101, u102
    { title: 'Stakeholder visibility', text: 'Progress and decisions stay visible so teams stay aligned.', at: 'stats', side: 'right' }, // about.u110, u111
    { title: 'Clear boundaries', text: 'Prevent scope creep with explicit scope, decisions, and change control.', at: 'scope', side: 'left' }, // about.u104, u105
    { title: 'Flexible specialist network', text: 'Bring vetted specialists when needed for design, engineering, or compliance.', at: 'vendors', side: 'left' }, // about.u113, u114
    { title: 'Documentation that remains', text: 'Keep the artifacts: plans, templates, playbooks, and decision logs.', at: 'doc', side: 'right' }, // about.u116, u117
  ] as { title: string; text: string; at: 'week' | 'owner' | 'stats' | 'scope' | 'vendors' | 'doc'; side: 'left' | 'right' }[],
};

/** What Our Clients Say (TASARIM.md §8.7): the five testimonials, verbatim (home.u091–u100; key-facts
 *  testimonials 1–5). `highlight`: the one sentence of each shown in the heading's voice (the plan's choice: their
 *  own words, a reading, §19 item 5). `initials`: the small plate by the name (no portraits). The arrows' accessible
 *  names are the old carousel's own (all-texts.json, the home page's aria-labels). */
export const clientsSay = {
  title: 'What Our Clients Say', // home.u091
  lead: 'Real feedback from projects we’ve delivered and products we’re building.', // home.u092
  note: 'Some client names are withheld by request.', // home.u100
  prev: 'Previous testimonial', // the old carousel's aria-label (all-texts.json, home)
  next: 'Next testimonial', // the old carousel's aria-label (all-texts.json, home)
  more: 'See more', // phones: opens the rest of a testimonial (interface label, not from the inventory)
  less: 'See less',
  items: [
    {
      quote: 'Our space is heavy on rules, hygiene standards, and operational discipline, so guessing is not an option. TT Solutions helped us break everything down, step by step, and turn requirements into budgets and realistic timelines (90 days, 180 days, one year). Calm execution, clear documentation, and no drama. That level of control is rare, and it made planning feel a lot less stressful.',
      attribution: 'Operations Lead, Saeed Aslani',
      org: 'Sigma Lab. Co.',
      tag: 'Regulated operations',
      highlight: 'Calm execution, clear documentation, and no drama.',
      initials: 'SA',
    },
    {
      quote: 'We were moving fast, but honestly, we didn\'t have a clean "this is the plan" for the first 90 days. TT Solutions came in and turned the chaos into a roadmap we could actually follow. The weekly cadence made a huge difference, and the business development plan wasn\'t theory, it was practical. I\'m genuinely grateful because it kept us focused while we were building the AI workflow and pushing the YouTube launch at the same time.',
      attribution: 'Founder, Ugur Dogac',
      org: 'Istiyorus Design Studio',
      tag: 'AI music generation',
      highlight: 'turned the chaos into a roadmap we could actually follow',
      initials: 'UD',
    },
    {
      quote: 'We were kind of stuck when we started. Things were running, but not efficiently, and growth felt messy. TT Solutions helped us zoom out, figure out what was actually slowing us down, and pick a direction with a few solid scenarios. The product expansion ideas were a big unlock for us. And when it came to the exit plan and negotiations, they represented us, and stayed steady the whole time. I\'m really thankful, because it was a high-pressure process, and they kept it grounded, so we could get more than we expected.',
      attribution: 'Founder, Camila Garcia',
      org: 'Purple Microgreens',
      tag: 'Operations turnaround',
      highlight: 'they represented us, and stayed steady the whole time',
      initials: 'CG',
    },
    {
      quote: 'I\'ll be direct: we needed speed, but we also needed someone to keep us from overbuilding. The strategy sprint was tight and efficient, and the MVP roadmap came out clearer than I expected. Team selection was also a big one, because choosing the wrong people would\'ve cost us months. With TT Solutions involved, it felt controlled and simple: decide, execute, move.',
      attribution: 'Co-Founder, Doga Tuce',
      org: 'Creator Backstage',
      tag: 'MVP roadmap',
      highlight: 'decide, execute, move.',
      initials: 'DT',
    },
    {
      quote: 'Yacht projects can spiral quickly if nobody has the full picture. What I liked about working with Mr. Tuzen is that he stayed cool under pressure and kept control of the moving parts: shipyard, vendors, third parties, timelines, decisions. It felt like having a strong "bridge" between everyone. I didn\'t have to chase updates or worry about gaps. The process was smoother than I expected, and I always knew where things stood.',
      attribution: 'Yacht Owner, J. G.',
      org: 'Confidential Client',
      tag: "Owner's representative",
      highlight: 'I always knew where things stood.',
      initials: 'JG',
    },
  ],
};

/** Engagement Options on the home page (TASARIM.md §8.8): the week ruler. The catalog's three formats, verbatim
 *  (services.u122–u133); the advisory's cadence from About's FAQ (“Advisory support can run on a monthly cadence.”,
 *  §19 item 24); under them the Contact FAQ's answer on fixed price and retainers (its second sentence). Where each
 *  bar ends is read from its span (§19 items 11 and 24: the inventory gives durations in three forms). Weeks on the
 *  ruler: 0 (the discovery meeting) to 13 (its end); ticks 1–12. */
export const engagementRuler = {
  title: 'Engagement Options', // services.u122
  lead: 'Choose the format that fits your stage.', // services.u123
  zero: '30-minute discovery meeting', // part of about.u256 “A 30-minute discovery meeting to assess fit and outline options.”
  unit: 'weeks', // part of services.u125 “(1–2 weeks)”
  items: [
    // solid to `solid`, fading out by `to`; its end marked at `mark`
    { name: 'Strategy Sprint', span: '1–2 weeks', text: 'Best when you need clarity fast. We define MVP scope, priorities, and a realistic execution plan.', kind: 'bar', solid: 1, to: 2, mark: 2 }, // services.u124–u126
    { name: 'Execution Support', span: '4–8+ weeks', text: 'We stay involved during delivery—guiding decisions, coordinating vendors, and keeping the build on track.', kind: 'bar', solid: 8, to: 11.5, mark: 8 }, // services.u127–u129
    // a dashed line to the ruler's end, a beat each month
    { name: 'Virtual CTO Add-on & Advisory', span: 'monthly cadence', text: 'For non-technical founders who need ongoing guidance on architecture, vendor management, and security basics.', kind: 'line', solid: 12, to: 13, mark: 0, beats: [4, 8, 12] }, // services.u130–u132 (two h3s joined, §19 item 41); span: about FAQ
  ] as { name: string; span: string; text: string; kind: 'bar' | 'line'; solid: number; to: number; mark: number; beats?: number[] }[],
  note: 'All engagements start with a short discovery meeting to clarify scope, timeline, and expectations.', // services.u133
  terms: 'Some engagements are fixed-scope and fixed-price, while others run as a monthly retainer for ongoing advisory, delivery governance, or support.', // contact FAQ, “Do you offer fixed-price work or ongoing support?” (its answer's second sentence)
};

/** Our Delivery Model (TASARIM.md §8.5): the four phases, their sentences and their deliverables, verbatim
 *  (about.u056–u097). The two lane names are interface labels (TASARIM.md §19, item 22). Where the line arrives,
 *  the end of the services pages' handover sentence (services-*.u146: “…, so your team can operate the system
 *  without us.”); under it their scope note (u147) and the way to How We Work. */
export const deliveryModel = {
  title: 'Our Delivery Model', // about.u056
  lead: 'A simple, repeatable approach designed to build momentum and sustain it with governance.', // about.u057
  lanes: ['TT Solutions', 'Your team'], // interface labels (plan §8.5; §19 item 22)
  deliverables: 'Deliverables', // about.u061 (“Deliverables:”), the lists' accessible name
  phases: [
    { name: 'Assess', text: 'We review goals, constraints, risks, and current operating reality.', items: ['Current-state snapshot', 'Risk register', 'Decision log setup'] }, // about.u059–u067
    { name: 'Define', text: 'We define scope, boundaries, success metrics, and the roadmap.', items: ['90-day plan', 'Milestones, roles and RACI', 'KPI draft'] }, // about.u069–u077
    { name: 'Execute', text: 'We run delivery with a weekly cadence and stakeholder alignment.', items: ['Sprint plan', 'Backlog priorities', 'Weekly status report'] }, // about.u079–u087
    { name: 'Stabilize and Handover', text: 'We document, train, and hand over the system to your team.', items: ['Playbook', 'Reporting templates', 'Handover session'] }, // about.u089–u097
  ],
  arrival: 'so your team can operate the system without us.', // services-*.u146 (its end)
  note: 'We keep scope realistic. If specialized needs arise, we bring in trusted specialists project-based.', // services-*.u147
  link: { label: 'How We Work', href: '/how-we-work' }, // menu label and the services pages' own heading (services-*.u133)
};

/** Footer (TASARIM.md §7.4). Shared layout: _shared-layout.md (home.u104–u128); offices and hours: contact.u057–u077. */
export const footer = {
  /** the tagline, the footer's one large line (home.u106 “Strategy • Delivery • Execution”) */
  tagline: company.tagline,
  /** the company's address for mail (privacy-policy.u090, cookie-policy.u056, both as mailto links) */
  email: 'contact@ttsolutionsintl.com',
  company: {
    title: 'Company', // home.u107
    // the menu's names (plan §6.2, §7.4); Careers from the footer (home.u112); Home is the logo
    links: [
      { label: 'About', href: '/about' },
      { label: 'How We Work', href: '/how-we-work' },
      { label: 'Insights', href: '/blog' },
      { label: 'Careers', href: '/careers' }, // home.u112
      { label: 'Contact', href: '/contact' }, // home.u110
    ],
  },
  services: { title: 'Services' }, // home.u113 (the six short names: services[].short, home.u114–u119)
  follow: { title: 'Follow Us', label: 'Follow on LinkedIn', href: company.linkedin }, // home.u120, home.u122
  offices: [
    { label: 'Headquarter', city: 'Los Angeles, CA, USA', zone: 'America/Los_Angeles', phone: company.phones[0] }, // contact.u057, u059, u061
    { label: 'Office', city: 'The Woodlands, TX, USA', zone: 'America/Chicago', phone: company.phones[1] }, // contact.u063, u065, u067
  ],
  /** Business hours (contact.u068–u077), in Pacific Time: what the open / closed state is computed from */
  hours: {
    title: 'Business Hours', // contact.u068
    rows: [
      { days: 'Monday - Friday', time: '9:00 AM - 6:00 PM PT' }, // contact.u069, u070
      { days: 'Saturday', time: '10:00 AM - 4:00 PM PT' }, // contact.u071, u072
      { days: 'Sunday', time: 'Closed' }, // contact.u073, u074
    ],
    zone: 'America/Los_Angeles', // “Pacific Time (PT) · Los Angeles, CA (UTC-8/UTC-7)”, contact.u076–u077
    /** minutes from midnight, PT, by weekday (0 = Sunday) */
    open: [null, [540, 1080], [540, 1080], [540, 1080], [540, 1080], [540, 1080], [600, 960]] as ([number, number] | null)[],
  },
  /** the live state of an office row */
  state: {
    open: 'Open', // TASLAK (new UI word; “Closed” is the site's own, contact.u074)
    closed: 'Closed', // contact.u074
  },
  copyright: '© 2026 TT Solutions Intl. LLC. All rights reserved.', // home.u123, the year the owner's (23 Nov 2026; TASARIM.md §19.15)
  legal: [
    { label: 'Privacy Policy', href: '/privacy-policy' }, // home.u124
    { label: 'Cookie Policy', href: '/cookie-policy' }, // home.u126
    { label: 'Sitemap', href: '/site-map' }, // home.u128
  ],
};

/** The sample weekly status report (about.u118–u142), verbatim: the site's one document with real content
 *  (TASARIM.md §8.6, §11.4). “Week 4 · Q1 2025” is the inventory's; its date is out of step (§19.15). */
export const weeklyReport = {
  name: 'Weekly Status Report', // about.u118
  meta: 'Week 4 · Q1 2025', // about.u119
  rows: [
    { k: 'Owner', v: 'Program Lead' }, // about.u120 “Owner: Program Lead”
    { k: 'Next milestone', v: 'Vendor selection' }, // about.u121 “Next milestone: Vendor selection”
  ],
  stats: [
    { k: 'Status', v: 'On track', tone: 'ok' }, // about.u122, u123
    { k: 'Milestones', v: '3/5' }, // about.u124, u125
    { k: 'Risks', v: '1 open', tone: 'warn' }, // about.u126, u127
  ] as { k: string; v: string; tone?: 'ok' | 'warn' | 'stop' }[],
  sections: [
    { title: 'Completed this week', mark: 'done', items: ['MVP scope finalized', 'Vendor shortlist confirmed'] }, // about.u129, u130
    { title: 'In progress', mark: 'run', items: ['Technical interviews', 'Contract negotiations'] }, // about.u132, u133
    { title: 'Risks & blockers', mark: 'risk', items: ['Budget approval pending'] }, // about.u135, u136
    { title: 'Key metrics', mark: 'run', items: ['On track for Q1 launch', '3 of 5 milestones complete'] }, // about.u138, u139
    { title: 'Next week focus', mark: 'run', items: ['Finalize vendor selection', 'Kick off sprint planning'] }, // about.u141, u142
  ] as { title: string; mark: 'done' | 'run' | 'risk'; items: string[] }[],
};

/** “How it works: Submit the form → we reply by email → you choose a time.” (about.u023): the three nodes of the
 *  small rail beside every closing call (TASARIM.md §5, §7.3) */
export const nextSteps = ['Submit the form', 'we reply by email', 'you choose a time'];

/** The FAQ component's own words (components/Faq.astro) */
export const faqUi = {
  search: 'Search questions', // TASLAK (new UI words)
  empty: 'No question matches your search.', // TASLAK (new UI words)
  /** for whoever does not find their question */
  ask: { label: 'Get in touch', href: '/contact' }, // blog.u027 “Get in touch →”, careers.u042
  /** the count under the search: “3 of 10” */
  count: (shown: number, all: number) => `${shown} of ${all}`, // TASLAK (new UI words)
};

/** The section index's own words (components/SectionIndex.astro, TASARIM.md §7.2) */
export const indexUi = {
  label: 'On this page', // TASLAK (the plan's name for the blog post's contents pill, §14.5)
};
