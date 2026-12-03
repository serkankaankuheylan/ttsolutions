/**
 * Every FAQ on the site, verbatim, page by page (site-audit/content/key-facts.json `faqs`, which copies the
 * answers that the live site only creates on click: content/pages/*.md, “FAQ answers”). 70 questions on 9 pages.
 * Rendered by components/Faq.astro; the answers are in the page's HTML (TASARIM.md §7.5).
 */
export interface Qa {
  q: string;
  a: string;
}

export const faq = {
  /** /about (10) */
  about: [
    { q: "What types of clients do you work with?", a: "Early-stage startups, SMEs modernizing operations, and established teams running complex delivery programs. The common thread is the need for clarity, ownership, and reliable execution." },
    { q: "Do you work as an owner's representative or PMO?", a: "Yes. We can act as an owner's representative or PMO when independent oversight, stakeholder coordination, and structured reporting are critical to progress and quality." },
    { q: "Do you work with non-technical founders?", a: "Yes. We translate business goals into a clear scope, plan, and delivery cadence. We can also coordinate vendors and keep execution moving with structured reporting and decision logs." },
    { q: "How do you handle scope changes?", a: "We define scope boundaries upfront. When changes arise, we document the decision, assess impact (timeline, cost, risk), and align with stakeholders before updating the plan." },
    { q: "Can you support both strategy and delivery?", a: "Yes. We help define the scope, priorities, and success metrics, then stay involved to run delivery with governance, a weekly cadence, and measurable outcomes." },
    { q: "What is a typical engagement length?", a: "Most engagements start with a short assessment and plan (often 1–2 weeks), followed by execution support (commonly 6–12+ weeks). Advisory support can run on a monthly cadence." },
    { q: "Do you provide engineering and implementation?", a: "We lead and govern delivery. Implementation can be handled by your team, your vendors, or our vetted partners when specialized expertise is needed, while we maintain milestones and reporting." },
    { q: "Can you sign a Non-Disclosure Agreement (NDA)?", a: "Yes. We routinely sign Non-Disclosure Agreements (NDAs) and mutual confidentiality agreements before discovery or engagement begins." },
    { q: "Do you work remotely or on-site?", a: "We are remote-first. On-site support is available when it materially improves outcomes (kickoffs, key workshops, stakeholder meetings, or critical project moments)." },
    { q: "What happens after I submit the form?", a: "We review your inputs and reply by email with a clear next step. If it looks like a fit, we send a scheduling link for a 30-minute discovery meeting." },
  ],
  /** /contact (8) */
  contact: [
    { q: "How quickly do you respond?", a: "We typically respond within 1 business day. If your request is time-sensitive, mention your timeline, and we will prioritize accordingly." },
    { q: "What happens after I submit the form?", a: "We review your inquiry, then send you a 30-minute discovery meeting link within 24 hours so you can choose a convenient time." },
    { q: "What should I include in my message?", a: "A short summary of your goal, current situation, constraints, and your preferred outcome. If you have a timeline or key stakeholders, include those too." },
    { q: "Can I share documents or a brief?", a: "Yes. You can attach a file to the form (up to 5 MB). If you need to share larger files, submit the form first, and we will follow up with a secure option." },
    { q: "Do you sign Non-Disclosure Agreement (NDA) before we share sensitive information?", a: "Yes. If your request involves confidential data, we can sign an NDA before reviewing detailed documents. You can still submit a high-level summary through the form to get started." },
    { q: "Who will I speak with on the discovery meeting?", a: "You will speak with a lead consultant who will clarify your goals, scope, and constraints, then recommend the most practical next steps." },
    { q: "Do you work internationally and across time zones?", a: "Yes. We work with clients globally and will schedule meetings in a time window that works for both sides. Most deliveries can be handled remotely." },
    { q: "Do you offer fixed-price work or ongoing support?", a: "Both. Some engagements are fixed-scope and fixed-price, while others run as a monthly retainer for ongoing advisory, delivery governance, or support." },
  ],
  /** /services (6) */
  services: [
    { q: "How do you tailor your approach to different industries?", a: "We use the same structured delivery method, but adapt priorities based on your market, constraints, and operational reality. When deeper domain input is required, we bring the right specialists or partners into the project." },
    { q: "What is a typical engagement timeline?", a: "Timelines depend on scope. Sprint-based work often runs 2 to 4 weeks, while larger projects may span multiple phases. We confirm scope and provide a clear plan after an initial intro meeting." },
    { q: "Do you work with international clients?", a: "Yes. We frequently support projects across the US, Türkiye, Europe, and the UAE. We are set up to work across time zones and in both English and Turkish." },
    { q: "How do you measure project success?", a: "We define success metrics at the start of each engagement. We track deliverable quality, timeline adherence, and measurable business impact, such as launch readiness, execution speed, and KPI improvements." },
    { q: "How do we get started?", a: "Start with a short intro meeting so we can understand your goal, constraints, and timeline. Then we recommend the right service and outline a clear next step, whether it is a sprint or a project plan." },
    { q: "Do you work with our team, or can you help us find one?", a: "Both. We can work with your internal team, coordinate an outsourced team, or help you shortlist and manage external specialists when needed." },
  ],
  /** /services/startup-execution (10) */
  startupExecution: [
    { q: "Do you build the product for us?", a: "We coordinate and manage delivery with your in-house developers or outsourced teams. If needed, we can help you find and manage specialized partners." },
    { q: "We are non-technical. Is this a problem?", a: "Not at all. Our role is to translate technical decisions into business clarity and guide you through the process." },
    { q: "How long does an MVP take?", a: "It depends on scope. We first define an MVP that can be shipped quickly, then iterate based on real user feedback." },
    { q: "What do you need from us to start?", a: "A short overview of your idea, target users, and goals. We will guide the rest and structure the next steps." },
    { q: "Can you support company setup or opening a branch abroad?", a: "Yes. We support the process at the project and advisory level, and coordinate with licensed providers in the relevant country when needed (for example, the US or UAE). We help you clarify the setup approach, align requirements, and keep execution moving." },
    { q: "How do you define scope and avoid surprises?", a: "We set clear deliverables, a weekly decision process, and transparent milestones. If scope changes, we document it and agree on the impact before moving forward." },
    { q: "Can you help with cybersecurity?", a: "Yes, at the advisory level: risk assessment, security basics, vendor guidance, and protecting key digital assets. For deeper technical work, we bring in specialized partners." },
    { q: "Do you work with any industry?", a: "Yes. Our core focus is helping early-stage teams execute, regardless of industry. We also have strong context in specific verticals." },
    { q: "Can you help with market entry planning?", a: "Yes. We can support market research, positioning, and an execution roadmap, often as a parallel or follow-on track (ties into Strategic Growth and Market Entry)." },
    { q: "What does the engagement typically look like?", a: "Most engagements start with a short discovery meeting to clarify scope, timeline, and priorities. From there, we align on a sprint or ongoing support format and start executing with a structured weekly cadence." },
  ],
  /** /services/virtual-cto (8) */
  virtualCto: [
    { q: "What exactly does a Virtual CTO do?", a: "A Virtual CTO provides senior technical leadership—strategy, architecture direction, and delivery oversight—without the cost of a full-time executive hire." },
    { q: "How is this different from hiring a developer or an agency?", a: "Developers build. Agencies deliver projects. A Virtual CTO ensures the right decisions, right scope, and right governance so the build doesn't drift, overcomplicate, or fail silently." },
    { q: "Will you write code or manage my developers day-to-day?", a: "Typically we don't act as full-time engineering management. We set direction, review critical decisions, create guardrails, and keep delivery accountable through milestones and reviews." },
    { q: "Can you work with my existing vendor or agency?", a: "Yes. We can act as your independent technical representative and improve scope clarity, delivery tracking, and quality standards." },
    { q: "How do you prevent overbuilding and wasted budget?", a: "We prevent waste by defining MVP boundaries, making trade-offs explicit, documenting decisions, and tracking delivery with measurable milestones instead of vague progress." },
    { q: "What if we don't know the best tech stack yet?", a: "That's common. We recommend a stack based on your product needs, team reality, budget, and timeline. Then we document why it was chosen and what risks to watch." },
    { q: "Do you help with security and compliance?", a: "We provide a practical baseline (access control, data handling, environments, vendor/security checklist). For regulated industries, we can scope deeper support as an add-on." },
    { q: "What does success look like after the engagement?", a: "You leave with clear technical direction, an executable plan, controlled risks, and a team or vendor working with accountability. This helps you launch and iterate with confidence." },
  ],
  /** /services/growth-market (8) */
  growthMarket: [
    { q: "What does 'market entry' mean in your approach?", a: "Market entry means selecting the right segment, clarifying positioning, choosing the best route to market, and building an execution plan that generates real customer conversations and pipeline. We focus on what you will do first, why it matters, and how you will measure progress." },
    { q: "How do you choose which segment to target first?", a: "We prioritize based on demand signals, urgency of the problem, willingness to pay, competitive intensity, your proof points, and your ability to reach decision makers. The goal is to pick the segment where you can win fastest with the least waste." },
    { q: "Do you help with positioning and messaging, or only strategy?", a: "Yes, we do both. We translate the strategy into positioning and messaging that your website, outreach, and sales conversations can use consistently." },
    { q: "Can this work if we are early stage and do not have strong traction yet?", a: "Yes. If you have an MVP or a clear offer, we can help you narrow the segment, validate assumptions quickly, and define a realistic go-to-market plan. If you are too early and the offer is not clear, we may recommend tightening the offer first before market entry execution." },
    { q: "Do you support outbound sales and lead generation planning?", a: "Yes. We define the outbound approach, ideal targets, messaging angles, and a practical cadence. We also set simple metrics so you can see what is working and adjust fast." },
    { q: "Do you work with partnerships and channel partners?", a: "Yes. We can build a partner strategy, define partner profiles, create a target list, and support outreach and workflow design. This is often handled as an optional add-on depending on scope." },
    { q: "How long does this usually take and what is the process?", a: "Most engagements start with discovery and alignment, then move into strategy and deliverables, followed by execution planning and cadence setup. The exact timeline depends on market complexity, how much research is needed, and how quickly your team can iterate." },
    { q: "Can you support company setup or opening a branch abroad?", a: "Yes. We support the process at the project and advisory level, and coordinate with licensed providers in the relevant country when needed (for example, the US or UAE). We help you clarify the setup approach, align requirements, and keep execution moving." },
  ],
  /** /services/pmo (6) */
  pmo: [
    { q: "Is this just project management?", a: "No. Project management runs a project. A PMO ensures consistent delivery across projects through a shared cadence, reporting, and controls." },
    { q: "Will this add bureaucracy and slow us down?", a: "No. We keep it lightweight and practical. The goal is clarity, faster decisions, and fewer surprises." },
    { q: "How fast do we see results?", a: "You get visibility quickly. Most teams have a clear dashboard and weekly delivery rhythm within 1 to 2 weeks." },
    { q: "Do you replace our team or existing PMs?", a: "No. We support your team with structure, coordination, and reporting. If you already have PMs, we help them operate in a consistent system." },
    { q: "What tools do you use?", a: "We work with your current stack (Jira, Notion, ClickUp, Asana, Monday) or set up a simple, low-maintenance toolset." },
    { q: "What if priorities change every week?", a: "That is exactly what the PMO is built for. We make trade-offs visible, manage scope changes, and keep delivery realistic through clear decision points." },
  ],
  /** /services/corporate-proxy (8) */
  corporateProxy: [
    { q: "What does \"proxy representation\" mean in practice?", a: "We act as an extension of your company for a defined scope. That can include attending meetings, representing you at events, coordinating stakeholders, and driving follow-ups. The goal is simple: protect your interests and move outcomes forward with clear documentation." },
    { q: "How do you make sure you represent our brand correctly?", a: "We start with a short alignment step and a pre-briefing pack: key messages, talk track, boundaries, do's and don'ts, and escalation rules. We do not improvise your positioning. We follow your direction and maintain consistent communication." },
    { q: "Can you negotiate or make decisions on our behalf?", a: "We can support negotiations by preparing talking points, tracking concessions, and facilitating follow-up. Final decisions stay with you unless you explicitly authorize decision rights in writing for a specific scenario." },
    { q: "Do you sign documents or act as a legal representative?", a: "No. We are not a legal proxy, and we do not sign contracts on your behalf. If something requires legal representation, we coordinate with your legal counsel or designated authorized signatories." },
    { q: "What types of engagements work best for this service?", a: "High-stakes moments where presence matters: key meetings, partner or vendor validation, trade shows, tender and RFP processes, and owner-side oversight situations where coordination and documentation reduce risk." },
    { q: "How do you report outcomes after meetings or events?", a: "You get clear notes, a contact summary, decisions captured, and an action tracker with owners and deadlines. For larger engagements, we also provide a post-engagement summary with opportunities, risks, and recommended next steps." },
    { q: "Can this include owner's representative work for marine or yacht projects?", a: "Yes, when the scope is defined as coordination, oversight, stakeholder management, and documentation. If technical inspections are required, we can coordinate with qualified specialists as an optional add-on." },
    { q: "How is this different from Strategic Growth or PMO?", a: "Strategic Growth focuses on market entry strategy, positioning, and go-to-market planning. PMO focuses on internal delivery systems and execution governance. Corporate Representation & Proxy focuses on external presence: representing you on the ground, managing stakeholders, and converting real-world interactions into measurable progress." },
  ],
  /** /services/transformation (6) */
  transformation: [
    { q: "Do you implement everything yourselves?", a: "Not always. We lead the scope, roadmap, and delivery structure. If specialist implementation is required (cloud engineering, advanced data work, security testing, etc.), we coordinate qualified professionals and keep delivery controlled through clear milestones and checkpoints." },
    { q: "What does \"digital transformation\" mean in your engagements?", a: "For us, it means making practical improvements to how the business operates using technology: clearer systems and ownership, better data and reporting, controlled tool changes, and a structured delivery rhythm. We focus on realistic, staged progress rather than risky \"big rebuilds.\"" },
    { q: "How do you prevent scope creep and \"black box\" delivery with vendors?", a: "We define scope boundaries, acceptance criteria, and a milestone plan upfront. During delivery, we maintain a consistent cadence (status, risks, decisions, and next steps) and keep a decision log to document and control changes." },
    { q: "What's the best way to start if we're not sure what we need?", a: "We start with a short assessment to understand your current setup, goals, constraints, and risks. Then we produce a 90-day action plan and a phased roadmap to help you move forward with clear priorities and ownership." },
    { q: "Can you help with AI initiatives without overpromising results?", a: "Yes. We approach AI as a scoped pilot: identify a practical use case, check data readiness, define a small pilot, and coordinate implementation if needed. We avoid hype and focus on measurable outcomes and clear next steps." },
    { q: "Do you provide sustainability services directly?", a: "Sustainability support is delivered with vetted specialists and partner firms. TT Solutions leads scoping, coordination, and structured reporting to keep the work measurable and on track. If sustainability is a priority, select it in the inquiry form and add your context in the notes." },
  ],
} satisfies Record<string, Qa[]>;

/** the FAQ section's heading on every page (about.u232, contact.u078, …) */
export const faqTitle = 'Frequently Asked Questions';
