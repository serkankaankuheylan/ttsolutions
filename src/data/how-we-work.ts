/**
 * How We Work (`/how-we-work`, TASARIM.md §11): the page's words, all from the inventory and word for word unless
 * marked TASLAK. The phases' long sentences are the service pages' own “How We Work” (services-*.u133–u146, the same
 * on all six); their deliverables About's (about.u059–u097); the week is About's “How We Run Engagements”
 * (about.u200–u231); the documents About's “What You Get with TT” (about.u098–u142); the formats the catalog's
 * (services.u122–u133) and the service pages' first sentences; the questions About's FAQ; the price the Contact FAQ.
 */
import { faq } from './faq';
import { weeklyReport } from './site';

export { weeklyReport };

/** the section index's names (TASLAK: short forms of the sections' own headings, as the service pages' index) */
export const hwwIndex = [
  { id: 'phases', label: 'Delivery model' },
  { id: 'week', label: 'How we run' },
  { id: 'documents', label: 'What you get' },
  { id: 'formats', label: 'Options' },
  { id: 'faq', label: 'FAQ' },
];

export const hwwHero = {
  title: 'How We Work', // services-*.u132 (the section's own heading, now the page's)
  lead: 'A lean, structured delivery approach designed for founders and growing teams.', // services-*.u133
  /** the two lanes' names: interface labels (TASARIM.md §19 item 22, as on the home page) */
  lanes: ['TT Solutions', 'Your team'],
  /** the beat down TT's rail gets its name here (part of services-transformation.u118 “… weekly cadence …”) */
  cadence: 'weekly cadence',
};

export const hwwPhases = {
  title: 'Our Delivery Model', // about.u056
  /** the length, from About's FAQ (“What is a typical engagement length?”: its first sentence) */
  length: 'Most engagements start with a short assessment and plan (often 1–2 weeks), followed by execution support (commonly 6–12+ weeks).',
  deliverables: 'Deliverables', // about.u061 (“Deliverables:”), the lists' accessible name
  phases: [
    {
      n: '01',
      name: 'Assess', // services-*.u135
      text: 'We start by understanding your goals, constraints, and current situation through in-depth consultations to capture your unique requirements.', // services-*.u136
      items: ['Current-state snapshot', 'Risk register', 'Decision log setup'], // about.u063–u067
    },
    {
      n: '02',
      name: 'Define', // u138
      text: 'We agree on scope, priorities, success metrics, and the plan, ensuring alignment with your vision and objectives.', // u139
      items: ['90-day plan', 'Milestones, roles and RACI', 'KPI draft'], // about.u073–u077
    },
    {
      n: '03',
      name: 'Execute', // u141
      text: 'We run the plan, remove blockers, and keep stakeholders aligned through transparent communication and measurable results.', // u142
      items: ['Sprint plan', 'Backlog priorities', 'Weekly status report'], // about.u083–u087
    },
    {
      n: '04',
      name: 'Stabilize & Handover', // u144
      // u145, its first part: the rest (“so your team can operate the system without us.”) is where the line arrives
      text: 'We finalize documentation, share the playbook, and run a handover session,',
      items: ['Playbook', 'Reporting templates', 'Handover session'], // about.u093–u097
    },
  ],
  arrival: 'so your team can operate the system without us.', // the end of u145
  note: 'We keep scope realistic. If specialized needs arise, we bring in trusted specialists project-based.', // u146
};

/** How We Run Engagements (about.u200–u231): the four of cadence and visibility are the ring's four stops */
export const hwwWeek = {
  title: 'How We Run Engagements', // about.u200
  lead: 'A lightweight operating system for predictable delivery and clear communication.', // about.u201
  cadence: {
    title: 'Cadence and visibility', // u203
    items: ['Weekly plan and priorities', 'Weekly status report with risks and blockers', 'Decision log kept up to date', 'Clear owners and next steps for every item'], // u205–u211
  },
  tools: {
    title: 'Tools and collaboration', // u213
    items: ['Notion or Google Docs for documentation', 'Jira or Trello for task tracking (client preference)', 'Slack and Email for day-to-day communication', 'Shared folders for artifacts and templates'], // u215–u221
  },
  style: {
    title: 'Working style', // u223
    items: ['Remote-first, time-boxed meetings', 'Async updates to reduce meeting load', 'Transparent communication with stakeholders', 'Documentation-first so progress stays visible'], // u225–u231
  },
};

/**
 * What You Get with TT (about.u098–u117): the six benefits, and the documents they lead to. Only the weekly report's
 * content is in the inventory (about.u118–u142, shown in full); the others are shown with their real columns and
 * empty, dotted rows (no invented data). Their names are About's deliverables; their columns the service pages'
 * descriptions of them (TASLAK: services-pmo.u102/u104 “… owners, mitigations …”, “… decisions … impact …”,
 * services-transformation.u074/u114 “… milestones and owners”, “… owners, and priorities”, services-pmo.u106 for the
 * playbook's parts). Which benefit leads to which document is a reading (TASLAK, §19).
 */
export const hwwDocs = {
  title: 'What You Get with TT', // about.u098
  lead: 'Senior-led delivery with governance, visibility, and artifacts you keep.', // about.u099
  docs: [
    { id: 'report', name: 'Weekly status report' }, // about.u087
    { id: 'decisions', name: 'Decision log', cols: ['Decision', 'Impact', 'Owner'] }, // about.u209 “Decision log kept up to date”
    { id: 'risks', name: 'Risk register', cols: ['Risk', 'Mitigation', 'Owner'] }, // about.u065
    { id: 'plan', name: '90-day plan', cols: ['Milestone', 'Priority', 'Owner'] }, // about.u073
    { id: 'raci', name: 'RACI', cols: ['Milestone', 'R', 'A', 'C', 'I'] }, // about.u075 “Milestones, roles and RACI”
    { id: 'playbook', name: 'Playbook', parts: ['Project kickoff', 'Milestone plan', 'Action tracking', 'Quality checkpoints'] }, // about.u093; services-pmo.u106
  ] as { id: string; name: string; cols?: string[]; parts?: string[] }[],
  benefits: [
    { title: 'Execution with governance', text: 'Weekly reporting cadence for progress, risks, blockers, and next steps.', doc: 'report' }, // u107, u108
    { title: 'Senior attention', text: 'Work directly with experienced leadership, not a junior delivery layer.', doc: 'risks' }, // u101, u102
    { title: 'Clear boundaries', text: 'Prevent scope creep with explicit scope, decisions, and change control.', doc: 'decisions' }, // u104, u105
    { title: 'Stakeholder visibility', text: 'Progress and decisions stay visible so teams stay aligned.', doc: 'plan' }, // u110, u111
    { title: 'Flexible specialist network', text: 'Bring vetted specialists when needed for design, engineering, or compliance.', doc: 'raci' }, // u113, u114
    { title: 'Documentation that remains', text: 'Keep the artifacts: plans, templates, playbooks, and decision logs.', doc: 'playbook' }, // u116, u117
  ],
};

/** The formats (services.u122–u133); a situation is its description's first sentence (TASARIM.md §11.5) */
export const hwwFormats = {
  title: 'Engagement Options', // services.u122
  lead: 'Choose the format that fits your stage.', // services.u123
  formats: [
    {
      id: 'sprint',
      situation: 'Best when you need clarity fast.', // services.u126, its first sentence
      name: 'Strategy Sprint', // u124
      span: '1–2 weeks', // u125
      text: 'We define MVP scope, priorities, and a realistic execution plan.', // u126, its second sentence
      bar: { solid: 1, to: 2, mark: 2 },
    },
    {
      id: 'support',
      situation: 'We stay involved during delivery.', // services-*.u153 (the service pages' Execution Support), its first sentence
      name: 'Execution Support', // u127
      span: '4–8+ weeks', // u128
      text: 'We guide key decisions, coordinate vendors, and keep the build on track.', // services-*.u153, its second sentence
      bar: { solid: 8, to: 11.5, mark: 8 },
    },
    {
      id: 'advisory',
      situation: 'For non-technical founders who need ongoing guidance on architecture, vendor management, and security basics.', // u132
      name: 'Virtual CTO Add-on & Advisory', // u130 + u131 (§19 item 41)
      span: 'monthly cadence', // about FAQ “Advisory support can run on a monthly cadence.”
      text: '',
      bar: { solid: 12, to: 13, mark: 0, beats: [4, 8, 12] },
    },
  ],
  /** the first step, the same for all three */
  first: 'All engagements start with a short discovery meeting to clarify scope, timeline, and expectations.', // u133
  /** the price (Contact FAQ “Do you offer fixed-price work or ongoing support?”, its answer) */
  price: 'Both. Some engagements are fixed-scope and fixed-price, while others run as a monthly retainer for ongoing advisory, delivery governance, or support.',
  price_q: 'Do you offer fixed-price work or ongoing support?', // contact.u093
};

/** the method's questions (TASARIM.md §11.6), About's FAQ in its order */
const ASK = ['How do you handle scope changes?', 'What is a typical engagement length?', 'Do you provide engineering and implementation?', 'Can you sign a Non-Disclosure Agreement (NDA)?', 'Do you work remotely or on-site?', 'What happens after I submit the form?'];
export const hwwFaq = faq.about.filter((x) => ASK.includes(x.q));
