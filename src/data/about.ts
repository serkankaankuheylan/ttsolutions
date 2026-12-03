/**
 * About, /about (TASARIM.md §12): every text verbatim from site-audit/content/pages/about.md (the id after each string is
 * its inventory id). What the plan adds is marked. The method (Our Delivery Model, What You Get with TT, How We Run
 * Engagements) is How We Work's now (§6.1): not here. The five testimonials are the home page's (data/site.ts
 * `clientsSay`); the FAQ is data/faq.ts `about`; the closing, data/pages.ts.
 */

export const about = {
  hero: {
    title: "About TT Solutions", // about.u018
    lead: "A senior, founder-led consultancy that turns strategy into delivery with clear governance and measurable outcomes.", // about.u019
    actions: [
      { label: "Request a consultation", href: '/contact', primary: true }, // about.u020
      // the live page sends this to /#services; the catalog is in the menu now (§6.1): the same words, its own page
      { label: "View services", href: '/services', primary: false }, // about.u021
    ],
    /** the structure's three labels (§12.1): the deck, the left leg, the right leg (scene/objects.ts GEOMETRY.emblem) */
    labels: ["Scope and decision control", "Structured delivery cadence", "Weekly status reporting"] as const, // about.u029, u025, u027
  },
  why: {
    title: "Why TT Solutions", // about.u041
    columns: [
      { title: "The gap we solve", text: "TT Solutions bridges the gap between business goals and real delivery. Execution often slows down when priorities are unclear, ownership is fragmented, and decisions are not documented." }, // about.u042–u043
      { title: "Our role", text: "We bring structure to ambiguity, translate strategy into an actionable plan, and run delivery with a steady cadence. The result is alignment, measurable progress, and a system your team can sustain after handover." }, // about.u044–u045
    ],
    expect: { title: "What you can expect", items: ["Outcomes over activity", "Scope and decisions stay visible", "Systems your team can run without us"] }, // about.u046–u052
    /** the plate cut in two at the logo's angle (§12.2): its label and its sentence, as the inventory has them */
    before: { label: "When to call us:", text: "Execution is stuck, ownership is unclear, or stakeholders need weekly visibility." }, // about.u053
    after: { label: "What changes:", text: "Clear scope, a delivery plan, weekly reporting, and fewer surprises." }, // about.u054
    /** the line that closes the section, in the heading's voice, two tones (the parts joined by spaces) */
    close: ['Founder-led. Senior delivery.', 'Governance that scales with your scope.'] as [string, string], // about.u055
  },
  words: {
    title: "Built for Clarity, Built for Delivery", // about.u030
    lead: "We step in when priorities are unclear, execution is stuck, or stakeholders need structure. We align teams around a plan, put governance in place, and deliver in focused sprints.", // about.u031
    items: [
      { word: "Clarity", text: "We define scope, boundaries, and what \"done\" means." }, // about.u033–u034
      { word: "Delivery", text: "We run the plan, remove blockers, and drive delivery." }, // about.u036–u037
      { word: "Accountability", text: "Progress, risks, and next steps stay visible every week." }, // about.u039–u040
    ],
  },
  /** §12.4: the founder's note. Its content comes from TT (portrait, name, title, a few sentences); without it the
   *  block does not open, nothing stands in for it. [Yer tutucu] */
  founder: null as null | { name: string; title: string; text: string; portrait: string },
  network: {
    title: "A Lean Core Team, Backed by a Trusted Network", // about.u143
    lead: "We operate as a compact senior team and scale only when needed through a vetted partner network. This keeps quality high, overhead low, and communication fast.", // about.u144
    items: [
      { name: "Product and UX", text: "User research, product design, and prototyping support to clarify what you are building." }, // about.u146–u147
      { name: "Engineering and Architecture", text: "Full-stack delivery and technical architecture support to build reliably and scale when needed." }, // about.u149–u150
      { name: "Data and Analytics", text: "Dashboards, KPI tracking, and reporting systems, including sustainability KPIs when relevant." }, // about.u152–u153
      { name: "Branding and Content", text: "Brand strategy, visual identity, and content creation to support positioning and go-to-market." }, // about.u155–u156
      { name: "Legal and Compliance", text: "Contracts, privacy, and compliance support coordinated through trusted specialists." }, // about.u158–u159
    ],
  },
  values: {
    title: "Our Values", // about.u160
    lead: "Principles that guide how we scope, deliver, and communicate.", // about.u161
    items: [
      { name: "Clarity", text: "Clear scope, clear decisions, clear next steps." }, // about.u163–u164
      { name: "Ownership", text: "Every outcome has a clear owner." }, // about.u166–u167
      { name: "Transparency", text: "No surprises. Progress and risks are always visible." }, // about.u169–u170
      { name: "Craft", text: "Quality deliverables that teams can use." }, // about.u172–u173
      { name: "Collaboration", text: "We align stakeholders and maintain shared momentum." }, // about.u175–u176
      { name: "Pragmatism", text: "Ship value quickly, iterate based on reality." }, // about.u178–u179
    ],
  },
  cases: {
    title: "Representative Engagements", // about.u180
    lead: "Examples of the outcomes we deliver across common scenarios.", // about.u181
    labels: ["Context", "Outcome"] as [string, string], // about.u184, u186
    /** each case's Context and Outcome sentence as the lines of a diff (§12.7): split where the inventory lists, the
     *  joining “and”s and the full stop left out; the words are the same (TASLAK, §19) */
    items: [
      { title: "Startup launch readiness (0-to-1 execution)", context: ["Non-technical founder", "early validation stage", "vendor selection uncertainty"], outcome: ["MVP scope", "vendor coordination", "launch readiness checklist", "a clear execution plan with owners"] }, // about.u183–u187
      { title: "PMO stabilization for a multi-stakeholder program", context: ["Distributed team", "unclear ownership", "missed milestones", "conflicting priorities"], outcome: ["Governance cadence", "weekly reporting", "decision log", "a milestone recovery plan stakeholders can follow"] }, // about.u189–u193
      { title: "Digital transformation scope definition", context: ["SME with legacy systems and unclear modernization priorities across teams"], outcome: ["Current-state snapshot", "a phased roadmap", "risk register", "a 90-day action plan with measurable KPIs"] }, // about.u195–u199
    ],
  },
  /** §12.8: the careers band (careers.u026, and the first sentence of careers.u027), to the Careers page */
  careers: {
    title: 'Why work with TT Solutions?', // careers.u026
    text: 'Small team, senior-level ownership, and clear communication.', // careers.u027 (its first sentence)
    link: { label: 'Careers', href: '/careers' }, // home.u112
  },
};
