/**
 * The service pages (TASARIM.md §10): every sentence verbatim from the inventory
 * (site-audit/content/pages/services-*.md; the id after each string is its inventory id). What the plan adds is
 * marked: “plan” for structure (codes, which sentence goes where, a deliverable's parenthesis read as its contents),
 * “TASLAK” for a reading that waits for TT's approval (TASARIM.md §19).
 *
 * Built one service first (S—01), as the plan orders (§21, step 4), then the other five in the same shape. How We Work
 * and Engagement Options read the same on all six pages; each page still carries its own copy, from its own file.
 */

export interface ServicePage {
  /** the object's id (scene/objects.ts) and the page's id (data/pages.ts: `service-${slug}`) */
  object: 's01' | 's02' | 's03' | 's04' | 's05' | 's06';
  slug: string;
  /** plan §6.1: the index number in the menu's order */
  code: string;
  /** the section index's short name (the footer's, home.u114–u119) */
  short: string;
  hero: {
    /** the H1 in its two tones (joined by a space: the verbatim heading) */
    title: [string, string];
    /** the one-sentence promise */
    promise: string;
  };
  about: {
    title: string;
    lead: string;
    /** the paragraphs after the first, at body size */
    body: string[];
    /** the summary sentence, the section's hero, in its two tones (joined by a space: verbatim) */
    summary: [string, string];
  };
  who: {
    title: string;
    lead: string;
    audiences: { name: string; marks: [string, string, string] }[];
    /** “Good to know: …” split after its label (joined by a space: verbatim) */
    notFit: [string, string];
  };
  what: {
    title: string;
    lead: string;
    steps: { n: string; title: string; items: string[] }[];
    /** the line's output, at the rail's end */
    outcome: string;
  };
  /** the proof band (plan §10.2): one sentence of the testimonial the plan names, and who said it (TASLAK: which
   *  sentence); or, where the plan names one of the inventory's own sentences, that sentence and what it answers */
  proof: { quote: string; attribution?: string; org?: string; tag?: string; context?: string };
  deliverables: {
    title: string;
    lead: string;
    coreTitle: string;
    /** each core deliverable a page: its name, and its parenthesis as its contents (plan §10.1) */
    core: { name: string; contents: string[] }[];
    addonsTitle: string;
    addons: { name: string; contents?: string }[];
    /** the notes under the deck (one, or two) */
    note: string[];
  };
  how: {
    title: string;
    lead: string;
    phases: { n: string; title: string; text: string }[];
    note: string;
  };
  engagement: {
    title: string;
    lead: string;
    options: { name: string; span: string; text: string }[];
    note: string;
  };
  /** the FAQ's key in data/faq.ts */
  faq: 'startupExecution' | 'virtualCto' | 'growthMarket' | 'pmo' | 'corporateProxy' | 'transformation';
  /** “often together” (plan §10.2, from the inventory's cross references): two other services' objects. TASLAK */
  often: [ServicePage['object'], ServicePage['object']];
}

export const servicePages: ServicePage[] = [
  {
    object: 's01',
    slug: 'startup-execution',
    code: 'S—01',
    short: 'Startup Execution', // home.u114
    hero: {
      title: ['0-to-1', 'Startup Execution'], // services-startup-execution.u026
      promise:
        'Turn your idea into a real, launch-ready business with a clear plan, the right team, and structured execution. Avoid getting lost in tech decisions, vendors, or chaos.', // .u027
    },
    about: {
      title: 'About This Service', // .u028
      lead: 'We help non-technical founders and early teams turn an idea into a clear plan and a realistic first launch without getting lost in tech decisions, vendors, or chaos. Together, we validate the problem and market need, define a lean MVP scope, and build a practical execution roadmap.', // .u029
      body: ['We then support you in choosing the right team or vendors, aligning the build with business goals, and keeping delivery on track with clear milestones, priorities, and communication. The result is a structured path from concept to launch readiness, designed to reduce costly wrong turns and help you move forward with confidence.'], // .u030
      summary: ['You bring the vision.', 'We turn it into a clear plan, a build roadmap, and a practical path to launch. We also help you avoid common early-stage mistakes.'], // .u032
    },
    who: {
      title: 'Who This Is For', // .u033
      lead: 'If you recognize yourself here, this service is a strong fit.', // .u034
      audiences: [
        { name: 'Non-Technical Founders', marks: ['No technical co-founder or CTO', 'Need clear decisions without jargon', 'Want to avoid costly wrong turns'] }, // .u035–u041
        { name: 'Early-Stage Startups (0→1)', marks: ['Turning an idea into an MVP plan', 'Need realistic scope and priorities', 'Preparing for pilot launch, users or investor discussions'] }, // .u042–u048
        { name: 'Small Teams Building Their First Product', marks: ['Limited internal technical capacity', 'Need vendor/developer coordination', 'Want a structured delivery approach'] }, // .u049–u055
        { name: 'SMEs Launching a New Digital Product', marks: ['Expanding into a new market or channel', 'Modernizing how the business operates', 'Need a roadmap and execution support'] }, // .u056–u062
      ],
      notFit: ['Good to know:', 'This is not the right fit if you already have a full senior product + engineering team and only need extra developers.'], // .u063
    },
    what: {
      title: 'What We Do', // .u064
      lead: 'We run your 0-to-1 journey as a structured delivery project, combining business, product, and execution.', // .u065
      steps: [
        { n: '1', title: 'Validate & De-risk', items: ['Problem definition, user personas, and value proposition', 'Assumptions mapping (what must be true for this to work)', 'Competitive scan and positioning (lightweight but useful)', 'MVP definition: must-haves vs. nice-to-haves'] }, // .u066–u075
        { n: '2', title: 'Plan the MVP', items: ['Product requirements (simple, readable PRD)', 'Feature prioritization and release plan', 'Architecture/tech approach guidance (high-level, vendor-friendly)', 'Budget ranges + delivery timeline planning'] }, // .u076–u085
        { n: '3', title: 'Build & Coordinate Execution', items: ['Team/vendor selection support (briefing, shortlisting, interviews)', 'Sprint planning, milestone tracking, and delivery oversight', 'Risk management: scope creep, delays, misalignment, quality issues', 'Communication bridge: translating business goals into build decisions'] }, // .u086–u095
        { n: '4', title: 'Launch & Next Steps', items: ['Pilot launch checklist + operational readiness', 'Feedback loop setup (what to measure, how to iterate)', 'Phase-2 roadmap (scale plan, markets, growth hypotheses)'] }, // .u096–u103
      ],
      outcome: 'We turn your 0-to-1 journey into clear decisions, documented scope, and milestone-based execution so you can launch without chaos.', // .u104
    },
    // plan §10.2: Doga Tuce's testimonial (MVP roadmap); TASLAK: the sentence chosen from it
    proof: {
      quote: 'The strategy sprint was tight and efficient, and the MVP roadmap came out clearer than I expected.', // home.testimonial-4 (key-facts testimonials, index 4)
      attribution: 'Co-Founder, Doga Tuce', // as the inventory gives it
      org: 'Creator Backstage',
      tag: 'MVP roadmap',
    },
    deliverables: {
      title: 'What You Get', // .u105
      lead: 'A clear set of documents and decisions that keep your 0-to-1 journey aligned, including scope, timeline, team, and launch readiness.', // .u106
      coreTitle: 'Core deliverables (typical)', // .u107
      // plan §10.1: “MVP Scope & Roadmap (phased release plan and feature priorities)” → a page named “MVP Scope &
      // Roadmap” whose contents are the parenthesis, item by item (its own words; the joining “and” dropped)
      core: [
        { name: 'MVP Scope & Roadmap', contents: ['phased release plan', 'feature priorities'] }, // .u109
        { name: 'Requirements Pack', contents: ['lean PRD', 'user flows', 'acceptance criteria'] }, // .u111
        { name: 'Business & Operating Model (lightweight)', contents: ['how it works', 'roles', 'key processes'] }, // .u113
        { name: 'Team / Vendor Plan', contents: ['roles needed', 'sourcing approach', 'shortlist', 'selection criteria'] }, // .u115
        { name: 'Delivery Plan', contents: ['timeline', 'milestones', 'risks', 'governance', 'a weekly tracking format'] }, // .u117
        { name: 'Launch Readiness Checklist + KPI starter set', contents: ['what to measure', 'a first iteration plan'] }, // .u119
      ],
      addonsTitle: 'Optional add-ons (as needed)', // .u120
      addons: [
        { name: 'Pitch & Investor Readiness Support', contents: 'story structure, deck outline, and Q&A prep. No funding promises.' }, // .u122
        { name: 'Market Entry Note', contents: 'country or region expansion assumptions, positioning, and first GTM steps' }, // .u124
        { name: 'Security & Compliance Baseline Guidance', contents: 'access control, data basics, and a vendor security checklist' }, // .u126
        { name: 'Company Setup & Expansion Support', contents: 'working with vetted incorporation partners to set up a new company or open a branch in another country, for example the USA or UAE' }, // .u128
        { name: 'Corporate Representation Support', contents: 'stakeholder coordination, introductions, and vendor or partner meetings when needed' }, // .u130
      ],
      note: ['Deliverables are adapted to your stage, budget, and timeline, with clear scope and written decisions to avoid surprises.'], // .u131 (its line break dropped)
    },
    how: {
      title: 'How We Work', // .u132
      lead: 'A lean, structured delivery approach designed for founders and growing teams.', // .u133
      phases: [
        { n: '01', title: 'Assess', text: 'We start by understanding your goals, constraints, and current situation through in-depth consultations to capture your unique requirements.' }, // .u134–u136
        { n: '02', title: 'Define', text: 'We agree on scope, priorities, success metrics, and the plan, ensuring alignment with your vision and objectives.' }, // .u137–u139
        { n: '03', title: 'Execute', text: 'We run the plan, remove blockers, and keep stakeholders aligned through transparent communication and measurable results.' }, // .u140–u142
        { n: '04', title: 'Stabilize & Handover', text: 'We finalize documentation, share the playbook, and run a handover session, so your team can operate the system without us.' }, // .u143–u145
      ],
      note: 'We keep scope realistic. If specialized needs arise, we bring in trusted specialists project-based.', // .u146
    },
    engagement: {
      title: 'Engagement Options', // .u147
      lead: 'Choose the format that fits your stage.', // .u148
      options: [
        { name: 'Strategy Sprint', span: '1–2 weeks', text: 'Best when you need clarity fast. We define MVP scope, priorities, and a realistic execution plan.' }, // .u149–u151 (its span without the brackets)
        { name: 'Execution Support', span: '4–8+ weeks', text: 'We stay involved during delivery. We guide key decisions, coordinate vendors, and keep the build on track.' }, // .u152–u154
        { name: 'Virtual CTO Add-on & Advisory', span: '', text: 'For non-technical founders who need ongoing guidance on architecture, vendor management, and security basics.' }, // .u155–u157 (two h3s joined)
      ],
      note: 'All engagements start with a short discovery meeting to clarify scope, timeline, and expectations.', // .u158
    },
    faq: 'startupExecution',
    often: ['s02', 's03'], // plan §10.2 “Sık birlikte: Virtual CTO, Strategic Growth & Market Entry” (TASLAK)
  },
  // the other five: each from its own inventory file (site-audit/content/pages/services-<slug>.json), ids as there
  {
    object: 's02',
    slug: 'virtual-cto',
    code: 'S—02',
    short: "Virtual CTO",
    hero: {
      title: ["Virtual CTO", "& IT Advisory"], // services-virtual-cto.u026
      promise: "Senior technical leadership without hiring a full-time CTO.", // .u027
    },
    about: {
      title: "About This Service", // .u028
      lead: "We act as your Virtual CTO and help you define the right technical strategy, architecture, and delivery plan for your product. If you're a non-technical founder or an early team without strong senior engineering leadership, we translate business goals into clear technical decisions, guide vendors or in-house developers, and keep execution aligned with scope, budget, and timeline.", // .u029
      body: ["You get a practical, decision-driven approach: what to build now, how to build it safely, how to choose the right team, and how to avoid common traps like overbuilding, poor vendor oversight, weak security basics, and unclear ownership."], // .u030
      summary: ["You focus on the business.", "We provide the technical direction, clarity, and oversight you need to move fast with confidence."], // .u032
    },
    who: {
      title: "Who This Is For", // .u033
      lead: "If you recognize yourself here, this service is a strong fit.", // .u034
      audiences: [
        { name: "Non-Technical Founders", marks: ["Need a senior technical partner to validate ideas and decisions", "Want clear, jargon-free explanations and options", "Don't want to hire a full-time CTO yet"] }, // .u035–u041
        { name: "Early Teams Without Senior Engineering Leadership", marks: ["Developers exist, but no strong technical leadership", "Architecture decisions are unclear or inconsistent", "Delivery is happening, but direction is missing"] }, // .u042–u048
        { name: "Founders Working With Vendors/Agencies", marks: ["Need vendor oversight and independent technical judgment", "Want better scoping, milestone tracking, and quality control", "Need protection against scope creep and \"black box\" delivery"] }, // .u049–u055
        { name: "SMEs Modernizing or Building Digital Products", marks: ["Building internal tools or a new customer-facing platform", "Need a roadmap + technical strategy that fits the business", "Need security basics, scalability, and maintainability from day one"] }, // .u056–u062
      ],
      notFit: ["Good to know:", "This is not the right fit if you already have a strong full-time CTO and mature engineering leadership in place."], // .u063
    },
    what: {
      title: "What We Do", // .u064
      lead: "We provide senior technical leadership as a structured advisory engagement, combining strategy, architecture direction, and delivery oversight to keep your build aligned and accountable.", // .u065
      steps: [
        { n: "1", title: "Assess & Align", items: ["Current-state review (product goals, constraints, team/vendor setup)", "Decision log: what must be decided now vs. later", "Risk mapping (budget, timeline, tech, security, delivery risks)"] }, // .u066–u073
        { n: "2", title: "Define the Tech Strategy", items: ["Architecture & stack guidance (practical, vendor-friendly)", "Build vs. buy recommendations (and what to avoid)", "MVP scope boundaries and technical milestones"] }, // .u074–u081
        { n: "3", title: "Guide Delivery & Execution", items: ["Sprint planning support + milestone tracking", "Vendor/team coordination and technical oversight", "Quality guardrails: code review approach, testing basics, release discipline"] }, // .u082–u089
        { n: "4", title: "Scale, Security & Governance Basics", items: ["Security baseline (access control, data handling, environment setup)", "Reliability basics (monitoring, error tracking, backups, incident readiness)", "Phase-2 roadmap (scaling plan, cost awareness, tech debt control)"] }, // .u090–u097
      ],
      outcome: "We provide senior technical direction and oversight through documented decisions, practical architecture guidance, and accountable delivery checkpoints.", // .u098
    },
    proof: { quote: "Developers build. Agencies deliver projects. A Virtual CTO ensures the right decisions, right scope, and right governance so the build doesn't drift, overcomplicate, or fail silently.", context: 'How is this different from hiring a developer or an agency?' } /* plan §10.2: the inventory's own sentence, the answer to this page's FAQ question */,
    deliverables: {
      title: "What You Get", // .u099
      lead: "A clear set of technical decisions, plans, and checkpoints that keep your product build aligned, including architecture direction, delivery milestones, risk control, and quality standards.", // .u100
      coreTitle: "Core deliverables (typical)", // .u101
      core: [
        { name: "Technical Strategy Brief", contents: ["stack", "architecture direction", "key trade-offs"] }, // .u103
        { name: "MVP Technical Plan", contents: ["milestones", "dependencies", "release approach"] }, // .u105
        { name: "Vendor/Team Execution Plan", contents: ["roles", "responsibilities", "workflow", "cadence"] }, // .u107
        { name: "Decision Log", contents: ["written decisions to keep alignment and prevent rework"] }, // .u109
        { name: "Risk Register", contents: ["top risks + mitigations", "updated during engagement"] }, // .u111
        { name: "Security & Reliability Baseline Checklist", contents: ["minimum viable \"do this now\""] }, // .u113
      ],
      addonsTitle: "Optional add-ons (as needed)", // .u114
      addons: [
        { name: "CTO support for hiring", contents: "role definition, interview loop, evaluation" }, // .u116
        { name: "Vendor selection support", contents: "briefing, shortlist, interview participation" }, // .u118
        { name: "Architecture review of an existing product", contents: "what to fix first, why" }, // .u120
        { name: "Cloud & cost guidance", contents: "right-sizing, avoid waste, simple guardrails" }, // .u122
        { name: "Pitch/Investor technical readiness", contents: "credible story, no hype promises" }, // .u124
      ],
      note: ["Deliverables are adapted to your stage, budget, and timeline, with clear scope and written decisions to avoid surprises."], // .u125 (line breaks dropped)
    },
    how: {
      title: "How We Work", // .u126
      lead: "A lean, structured delivery approach designed for founders and growing teams.", // .u127
      phases: [
        { n: "01", title: "Assess", text: "We start by understanding your goals, constraints, and current situation through in-depth consultations to capture your unique requirements." }, // .u128–u130
        { n: "02", title: "Define", text: "We agree on scope, priorities, success metrics, and the plan, ensuring alignment with your vision and objectives." }, // .u131–u133
        { n: "03", title: "Execute", text: "We run the plan, remove blockers, and keep stakeholders aligned through transparent communication and measurable results." }, // .u134–u136
        { n: "04", title: "Stabilize & Handover", text: "We finalize documentation, share the playbook, and run a handover session, so your team can operate the system without us." }, // .u137–u139
      ],
      note: "We keep scope realistic. If specialized needs arise, we bring in trusted specialists project-based.", // .u140
    },
    engagement: {
      title: "Engagement Options", // .u141
      lead: "Choose the format that fits your stage.", // .u142
      options: [
        { name: "Strategy Sprint", span: "1–2 weeks", text: "Best when you need clarity fast. We define MVP scope, priorities, and a realistic execution plan." }, // .u143–u145
        { name: "Execution Support", span: "4–8+ weeks", text: "We stay involved during delivery. We guide key decisions, coordinate vendors, and keep the build on track." }, // .u146–u148
        { name: "Virtual CTO Add-on & Advisory", span: "", text: "For non-technical founders who need ongoing guidance on architecture, vendor management, and security basics." }, // .u149–u151
      ],
      note: "All engagements start with a short discovery meeting to clarify scope, timeline, and expectations.", // .u152
    },
    faq: 'virtualCto',
    often: ['s01', 's06'], // plan §10.2 (TASLAK)
  },
  {
    object: 's03',
    slug: 'growth-market',
    code: 'S—03',
    short: "Growth & Market",
    hero: {
      title: ["Strategic Growth", "& Market Entry"], // services-growth-market.u026
      promise: "Grow into the right markets with a clear strategy, the right positioning, and a practical execution plan.", // .u027
    },
    about: {
      title: "About This Service", // .u028
      lead: "Entering a new market is not just about marketing. It is about selecting the right segment, defining your value proposition, choosing the right route to market, and building a sales motion that matches your product and budget.", // .u029
      body: ["We help you validate demand, analyze competitors, clarify your positioning, and design a go-to-market plan you can actually execute. Whether you are expanding into a new city, state, or country, we reduce guesswork and turn growth into a structured plan with measurable steps."], // .u030
      summary: ["A market entry plan", "that is clear, realistic, and built to win real customers."], // .u032
    },
    who: {
      title: "Who This Is For", // .u033
      lead: "If you recognize yourself here, this service is a strong fit.", // .u034
      audiences: [
        { name: "Early-stage startups preparing to sell", marks: ["You have a product or MVP and need a clear go-to-market plan", "You want to define positioning, pricing logic, and your first sales motion", "You need focus on the right customer segment"] }, // .u035–u041
        { name: "Founders entering a new region or country", marks: ["You are expanding to a new market and need a roadmap", "You need local competitor and customer insight", "You want to avoid expensive trial and error"] }, // .u042–u048
        { name: "SMEs launching a new service or product line", marks: ["You have traction in one area and want to replicate it elsewhere", "You need a structured approach to messaging, channels, and outreach", "You want predictable pipeline building"] }, // .u049–u055
        { name: "Teams with inconsistent growth results", marks: ["You are doing activities but results are not steady", "Lead quality is mixed and conversion is unclear", "You need better targeting, messaging, and a tighter process"] }, // .u056–u062
        { name: "Companies building partnerships as a growth channel", marks: ["You want strategic partnerships for distribution or credibility", "You need a partner target list and outreach strategy", "You want a simple partner workflow and tracking system"] }, // .u063–u069
      ],
      notFit: ["Good to know:", "This is not the right fit if you already have clear positioning, a validated channel strategy, and a consistent pipeline in the target market, and you only need more sales capacity."], // .u070
    },
    what: {
      title: "What We Do", // .u071
      lead: "We help you enter new markets with clarity by defining the right segment, sharpening your positioning, and building a practical go-to-market plan you can execute.", // .u072
      steps: [
        { n: "1", title: "Market and customer discovery", items: ["Define your ideal customer profile and priority segment", "Identify the strongest use cases and buying triggers", "Clarify decision makers, objections, and purchase process"] }, // .u073–u080
        { n: "2", title: "Competitive and positioning strategy", items: ["Competitor mapping and differentiation", "Positioning statement and messaging pillars", "Value proposition refinement and proof points"] }, // .u081–u088
        { n: "3", title: "Go-to-market plan and channel strategy", items: ["Route to market recommendation (direct sales, partners, inbound, outbound)", "Channel tests plan with budget and timeline assumptions", "Pricing and packaging guidance at a high level"] }, // .u089–u096
        { n: "4", title: "Execution system for pipeline and momentum", items: ["Outreach plan and sales process basics", "Target account list or segment list structure", "Metrics and weekly cadence so progress is trackable"] }, // .u097–u104
      ],
      outcome: "We turn growth and market entry into a focused plan with clear positioning, realistic channels, and measurable execution steps.", // .u105
    },
    proof: { quote: "The weekly cadence made a huge difference, and the business development plan wasn't theory, it was practical.", attribution: 'Founder, Ugur Dogac', org: 'Istiyorus Design Studio', tag: 'AI music generation' } /* home.testimonial-2 (TASLAK: the sentence) */,
    deliverables: {
      title: "What You Get", // .u106
      lead: "A clear set of documents and decisions that keep your market entry aligned, including targeting, positioning, channel strategy, and a practical execution roadmap.", // .u107
      coreTitle: "Core deliverables (typical)", // .u108
      core: [
        { name: "Market Entry Strategy Brief", contents: ["target segment", "assumptions", "risks", "route to market"] }, // .u110
        { name: "ICP and Buyer Insights", contents: ["who to target", "triggers", "objections", "buying process"] }, // .u112
        { name: "Positioning and Messaging Pack", contents: ["positioning statement", "messaging pillars", "proof points"] }, // .u114
        { name: "GTM Channel Plan and Experiment Roadmap", contents: ["channel priorities", "tests", "timeline", "budget-level guidance"] }, // .u116
        { name: "Sales Motion and Outreach Playbook", contents: ["cadence", "outreach approach", "qualification basics", "follow-up rhythm"] }, // .u118
        { name: "Execution Cadence and KPI Outline", contents: ["weekly focus", "ownership", "core metrics", "simple tracking format"] }, // .u120
      ],
      addonsTitle: "Optional add-ons (as needed)", // .u121
      addons: [
        { name: "Partnership Strategy Support", contents: "partner profiles, target list, outreach plan, tracking workflow" }, // .u123
        { name: "Competitive Deep Dive", contents: "key competitors, differentiation angles, pricing signals, what to avoid" }, // .u125
        { name: "Pricing and Packaging Guidance", contents: "tier logic, validation approach, positioning implications" }, // .u127
        { name: "Company Setup & Expansion Support", contents: "working with vetted incorporation partners to set up a new company or open a branch in another country, for example the USA or UAE" }, // .u129
        { name: "Corporate Representation Support", contents: "stakeholder coordination, introductions, and partner meetings when needed" }, // .u131
      ],
      note: ["Deliverables are adapted to your stage, budget, and timeline, with clear scope and written decisions to avoid surprises."], // .u132 (line breaks dropped)
    },
    how: {
      title: "How We Work", // .u133
      lead: "A lean, structured delivery approach designed for founders and growing teams.", // .u134
      phases: [
        { n: "01", title: "Assess", text: "We start by understanding your goals, constraints, and current situation through in-depth consultations to capture your unique requirements." }, // .u135–u137
        { n: "02", title: "Define", text: "We agree on scope, priorities, success metrics, and the plan, ensuring alignment with your vision and objectives." }, // .u138–u140
        { n: "03", title: "Execute", text: "We run the plan, remove blockers, and keep stakeholders aligned through transparent communication and measurable results." }, // .u141–u143
        { n: "04", title: "Stabilize & Handover", text: "We finalize documentation, share the playbook, and run a handover session, so your team can operate the system without us." }, // .u144–u146
      ],
      note: "We keep scope realistic. If specialized needs arise, we bring in trusted specialists project-based.", // .u147
    },
    engagement: {
      title: "Engagement Options", // .u148
      lead: "Choose the format that fits your stage.", // .u149
      options: [
        { name: "Strategy Sprint", span: "1–2 weeks", text: "Best when you need clarity fast. We define MVP scope, priorities, and a realistic execution plan." }, // .u150–u152
        { name: "Execution Support", span: "4–8+ weeks", text: "We stay involved during delivery. We guide key decisions, coordinate vendors, and keep the build on track." }, // .u153–u155
        { name: "Virtual CTO Add-on & Advisory", span: "", text: "For non-technical founders who need ongoing guidance on architecture, vendor management, and security basics." }, // .u156–u158
      ],
      note: "All engagements start with a short discovery meeting to clarify scope, timeline, and expectations.", // .u159
    },
    faq: 'growthMarket',
    often: ['s05', 's01'], // plan §10.2 (TASLAK)
  },
  {
    object: 's04',
    slug: 'pmo',
    code: 'S—04',
    short: "PMO",
    hero: {
      title: ["Project Management", "Office (PMO)"], // services-pmo.u026
      promise: "Deliver projects on time, on budget, and with full visibility.", // .u027
    },
    about: {
      title: "About This Service", // .u028
      lead: "When you run multiple initiatives at once, the biggest problem is not effort. It is lack of visibility and coordination. Deadlines slip, priorities change mid-week, and leaders end up chasing updates instead of making decisions.", // .u029
      body: ["Our PMO service puts a simple operating system in place so everyone knows what is happening, what is at risk, and what needs a decision. You get one clear weekly rhythm, one reporting format, and practical controls that keep projects moving without adding bureaucracy."], // .u030
      summary: ["We build and run a lightweight PMO layer", "that improves delivery speed, reduces surprises, and gives leadership a clear view of progress across all active projects."], // .u032
    },
    who: {
      title: "Who This Is For", // .u033
      lead: "If you recognize yourself here, this service is a strong fit.", // .u034
      audiences: [
        { name: "Teams Running Multiple Workstreams", marks: ["You are managing several initiatives in parallel, and visibility is inconsistent", "Ownership and timelines are not always clear across teams", "Progress updates require chasing people and piecing information together"] }, // .u035–u041
        { name: "Organizations Struggling with Predictable Delivery", marks: ["Deadlines slip due to shifting priorities and unclear scope boundaries", "Risks and dependencies are discovered late, not early", "Teams feel busy, but delivery does not feel reliable week to week"] }, // .u042–u048
        { name: "Vendor-Heavy or Cross-Team Execution", marks: ["External partners or multiple departments drive critical parts of delivery", "Handoffs, dependencies, and approvals create delays and rework", "You need a consistent way to track performance, quality, and accountability"] }, // .u049–u055
      ],
      notFit: ["Good to know:", "This is not the right fit if you only need a one-time project plan for a small task, or if you already have a mature PMO with consistent reporting and governance in place."], // .u056
    },
    what: {
      title: "What We Do", // .u057
      lead: "We put structure around execution, so projects move forward with clarity. Our focus is simple: create one operating rhythm, one source of truth, and the right controls to keep delivery predictable.", // .u058
      steps: [
        { n: "1", title: "Delivery Operating System", items: ["A clear weekly rhythm for planning and status", "Defined roles, ownership, and escalation path", "Simple templates and rules that teams actually use"] }, // .u059–u066
        { n: "2", title: "Project and Portfolio Tracking", items: ["One dashboard for all active initiatives", "Milestones, owners, and deadlines clearly visible", "Dependencies and bottlenecks mapped and managed"] }, // .u067–u074
        { n: "3", title: "Risk and Scope Control", items: ["Risk and issue tracking that prevents surprises", "Change requests handled with impact and trade-offs", "Quality checkpoints before \"done\" is accepted"] }, // .u075–u082
        { n: "4", title: "Executive Reporting", items: ["Leadership-ready weekly updates", "What is on track, what is off track, and what needs a decision", "Less status chasing, faster decisions"] }, // .u083–u090
      ],
      outcome: "We turn busy, scattered execution into predictable delivery with clear ownership, a single weekly rhythm, and leadership-ready visibility.", // .u091
    },
    proof: { quote: 'Calm execution, clear documentation, and no drama.', attribution: 'Operations Lead, Saeed Aslani', org: 'Sigma Lab. Co.', tag: 'Regulated operations' } /* home.testimonial-1 (TASLAK: the sentence) */,
    deliverables: {
      title: "What You Get", // .u092
      lead: "A clear set of documents, tracking, and operating rhythms that make delivery predictable across all active initiatives, including ownership, timelines, risks, and leadership-ready reporting.", // .u093
      coreTitle: "Core deliverables (typical)", // .u094
      core: [
        { name: "PMO Operating Model and Cadence", contents: ["weekly rhythm", "meeting structure", "roles", "escalation path"] }, // .u096
        { name: "Portfolio Dashboard", contents: ["single source of truth for projects", "status", "milestones", "owners", "dependencies"] }, // .u098
        { name: "Weekly Status Pack", contents: ["leadership-ready weekly update format", "what is on track", "what is at risk", "decisions needed"] }, // .u100
        { name: "Risk, Issue, and Dependency Log", contents: ["RAID tracking with owners", "mitigations", "follow-ups"] }, // .u102
        { name: "Decision Log and Change Control", contents: ["written decisions", "scope change requests", "impact", "trade-offs"] }, // .u104
        { name: "Delivery Templates and Playbook", contents: ["project kickoff", "milestone plan", "action tracking", "quality checkpoints"] }, // .u106
      ],
      addonsTitle: "Optional add-ons (as needed)", // .u107
      addons: [
        { name: "Vendor Delivery Management", contents: "vendor plans, weekly follow-ups, acceptance criteria, performance tracking, escalation" }, // .u109
        { name: "Launch PMO", contents: "focused delivery support for a specific goal like product launch, market entry, migration, or major rollout" }, // .u111
        { name: "Tooling Setup and Dashboards", contents: "Jira, Notion, ClickUp, Asana setup, workflows, and reporting dashboards" }, // .u113
        { name: "PM Enablement and Training", contents: "light training for project owners and team leads to run the system consistently" }, // .u115
      ],
      note: ["Deliverables are adapted to your stage, budget, and timeline, with clear scope and written decisions to avoid surprises."], // .u116 (line breaks dropped)
    },
    how: {
      title: "How We Work", // .u117
      lead: "A lean, structured delivery approach designed for founders and growing teams.", // .u118
      phases: [
        { n: "01", title: "Assess", text: "We start by understanding your goals, constraints, and current situation through in-depth consultations to capture your unique requirements." }, // .u119–u121
        { n: "02", title: "Define", text: "We agree on scope, priorities, success metrics, and the plan, ensuring alignment with your vision and objectives." }, // .u122–u124
        { n: "03", title: "Execute", text: "We run the plan, remove blockers, and keep stakeholders aligned through transparent communication and measurable results." }, // .u125–u127
        { n: "04", title: "Stabilize & Handover", text: "We finalize documentation, share the playbook, and run a handover session, so your team can operate the system without us." }, // .u128–u130
      ],
      note: "We keep scope realistic. If specialized needs arise, we bring in trusted specialists project-based.", // .u131
    },
    engagement: {
      title: "Engagement Options", // .u132
      lead: "Choose the format that fits your stage.", // .u133
      options: [
        { name: "Strategy Sprint", span: "1–2 weeks", text: "Best when you need clarity fast. We define MVP scope, priorities, and a realistic execution plan." }, // .u134–u136
        { name: "Execution Support", span: "4–8+ weeks", text: "We stay involved during delivery. We guide key decisions, coordinate vendors, and keep the build on track." }, // .u137–u139
        { name: "Virtual CTO Add-on & Advisory", span: "", text: "For non-technical founders who need ongoing guidance on architecture, vendor management, and security basics." }, // .u140–u142
      ],
      note: "All engagements start with a short discovery meeting to clarify scope, timeline, and expectations.", // .u143
    },
    faq: 'pmo',
    often: ['s06', 's05'], // plan §10.2 (TASLAK)
  },
  {
    object: 's05',
    slug: 'corporate-proxy',
    code: 'S—05',
    short: "Corporate Proxy",
    hero: {
      title: ["Corporate Representation", "& Proxy"], // services-corporate-proxy.u026
      promise: "Be present where it matters, without being everywhere.", // .u027
    },
    about: {
      title: "About This Service", // .u028
      lead: "Your business can move fast across markets, partners, and events, but your time and physical presence cannot. Corporate Representation & Proxy is built for moments where showing up changes outcomes: a meeting you cannot miss, a partner you need to vet in person, a tender process that demands on-the-ground follow-through, or an event where genuine relationships are formed.", // .u029
      body: ["We step in as an extension of your company, representing your interests professionally and consistently. We document everything, keep decisions transparent, and ensure every interaction leads to clear next steps. You stay in control, while we make sure things move forward on the ground."], // .u030
      summary: ["We represent your company in high-stakes environments,", "protect your interests, and turn real-world presence into measurable progress."], // .u032
    },
    who: {
      title: "Who This Is For", // .u033
      lead: "If you recognize yourself here, this service is a strong fit.", // .u034
      audiences: [
        { name: "Founders and executives managing multiple regions", marks: ["Critical meetings happen across locations, and you cannot attend them all", "You need trusted representation aligned with your priorities and messaging", "You want transparent reporting, decisions captured, and next steps followed through"] }, // .u035–u041
        { name: "Companies entering a new market or partnership", marks: ["You need on-the-ground presence to validate partners, vendors, or channels", "You want to reduce risk before making bigger commitments", "You need structured meetings, follow-ups, and stakeholder coordination"] }, // .u042–u048
        { name: "Teams running tenders, bids, or stakeholder-heavy processes", marks: ["You manage complex timelines with multiple decision makers", "Progress depends on consistent follow-up and process discipline", "You need documentation, action tracking, and accountability"] }, // .u049–u055
        { name: "Brands attending trade shows and industry events", marks: ["You want more than attendance; you want outcomes and momentum", "You need structured meeting coverage and proper lead capture", "You want follow-ups that convert conversations into next steps"] }, // .u056–u062
        { name: "Asset-heavy projects needing owner-side oversight", marks: ["You work with multiple vendors, milestones, and approvals", "You need someone to protect the owner's interests and document progress", "This can include owner's representative style support, including marine and yacht projects"] }, // .u063–u069
      ],
      notFit: ["Good to know:", "This is not the right fit if you need a full-time sales team or a permanent local office presence."], // .u070
    },
    what: {
      title: "What We Do", // .u071
      lead: "We act as your on-the-ground representative. The focus is not only attendance, but structured execution: clear agenda, disciplined follow-up, documentation, and results.", // .u072
      steps: [
        { n: "1", title: "Executive Representation and On-the-Ground Presence", items: ["Attend meetings, events, and stakeholder sessions aligned with your messaging and priorities", "Present your company professionally and consistently in high-stakes environments", "Keep conversations focused on outcomes, decisions, and next steps"] }, // .u073–u080
        { n: "2", title: "Stakeholder Coordination and Follow-Through", items: ["Schedule, confirm, and manage meetings across multiple parties", "Drive follow-ups so momentum does not stall after the first conversation", "Track actions, owners, and deadlines so progress is visible and accountable"] }, // .u081–u088
        { n: "3", title: "Interest Protection and Process Oversight", items: ["Identify red flags early and surface risks before they become costly", "Clarify scope, expectations, and commitments with all involved parties", "Maintain boundaries and escalation paths so decisions stay under your control"] }, // .u089–u096
        { n: "4", title: "Documentation and Outcome Reporting", items: ["Capture meeting notes, decisions, and action items in a clear format", "Provide contact summaries and opportunity snapshots you can act on", "Deliver a post-engagement report with recommendations and next steps"] }, // .u097–u104
      ],
      outcome: "We turn real-world presence into measurable progress through structured representation, disciplined follow-up, and clear reporting.", // .u105
    },
    proof: { quote: 'It felt like having a strong "bridge" between everyone.', attribution: 'Yacht Owner, J. G.', org: 'Confidential Client', tag: "Owner's representative" } /* home.testimonial-5 (TASLAK: the sentence) */,
    deliverables: {
      title: "What You Get", // .u106
      lead: "You get a clear representation plan, structured execution on the ground, and documentation you can rely on. Everything is designed to protect your interests, keep momentum, and turn meetings and presence into concrete next steps.", // .u107
      coreTitle: "Core deliverables (typical)", // .u108
      core: [
        { name: "Representation plan for the engagement", contents: ["goals", "stakeholders", "agenda", "success metrics"] }, // .u110
        { name: "Pre-briefing pack", contents: ["talk track", "key messages", "do's and don'ts", "boundaries"] }, // .u112
        { name: "On-the-ground execution and stakeholder coordination", contents: ["meetings", "events", "follow-ups"] }, // .u114
        { name: "Documentation & reporting", contents: ["notes", "contact list", "action tracker", "decision log"] }, // .u116
        { name: "Post-engagement summary", contents: ["results", "opportunities", "risks", "recommended next steps"] }, // .u118
      ],
      addonsTitle: "Optional add-ons (as needed)", // .u119
      addons: [
        { name: "Partner/vendor shortlist + screening calls before in-person meetings" }, // .u121
        { name: "Event support package", contents: "booth staffing plan, lead capture template, follow-up sequences" }, // .u123
        { name: "Tender/RFP coordination layer", contents: "timeline, submissions checklist, stakeholder Q&A log" }, // .u125
        { name: "Local field intelligence snapshots tied to the engagement", contents: "not a full strategy project" }, // .u127
        { name: "Specialist support coordination when technical inspection is required", contents: "through qualified partners" }, // .u129
        { name: "Translation and bilingual meeting support (TR/EN) if needed" }, // .u131
      ],
      note: ["Deliverables are adapted to your stage, budget, and timeline, with clear scope and written decisions to avoid surprises."], // .u132 (line breaks dropped)
    },
    how: {
      title: "How We Work", // .u133
      lead: "A lean, structured delivery approach designed for founders and growing teams.", // .u134
      phases: [
        { n: "01", title: "Assess", text: "We start by understanding your goals, constraints, and current situation through in-depth consultations to capture your unique requirements." }, // .u135–u137
        { n: "02", title: "Define", text: "We agree on scope, priorities, success metrics, and the plan, ensuring alignment with your vision and objectives." }, // .u138–u140
        { n: "03", title: "Execute", text: "We run the plan, remove blockers, and keep stakeholders aligned through transparent communication and measurable results." }, // .u141–u143
        { n: "04", title: "Stabilize & Handover", text: "We finalize documentation, share the playbook, and run a handover session, so your team can operate the system without us." }, // .u144–u146
      ],
      note: "We keep scope realistic. If specialized needs arise, we bring in trusted specialists project-based.", // .u147
    },
    engagement: {
      title: "Engagement Options", // .u148
      lead: "Choose the format that fits your stage.", // .u149
      options: [
        { name: "Strategy Sprint", span: "1–2 weeks", text: "Best when you need clarity fast. We define MVP scope, priorities, and a realistic execution plan." }, // .u150–u152
        { name: "Execution Support", span: "4–8+ weeks", text: "We stay involved during delivery. We guide key decisions, coordinate vendors, and keep the build on track." }, // .u153–u155
        { name: "Virtual CTO Add-on & Advisory", span: "", text: "For non-technical founders who need ongoing guidance on architecture, vendor management, and security basics." }, // .u156–u158
      ],
      note: "All engagements start with a short discovery meeting to clarify scope, timeline, and expectations.", // .u159
    },
    faq: 'corporateProxy',
    often: ['s03', 's04'], // plan §10.2 (TASLAK)
  },
  {
    object: 's06',
    slug: 'transformation',
    code: 'S—06',
    short: "Transformation",
    hero: {
      title: ["Digital Transformation", "& Sustainability"], // services-transformation.u026
      promise: "Bring structure to your digital change and turn plans into execution.", // .u027
    },
    about: {
      title: "About This Service", // .u028
      lead: "Digital transformation often fails not because the idea is wrong, but because execution becomes fragmented. Systems, data, vendors, and internal teams move in different directions, and the work ends up as a list of tasks without a clear outcome. We help you avoid that by defining scope, prioritizing what matters, and running a structured delivery rhythm with transparent reporting.", // .u029
      body: ["This service is designed for companies that want practical progress without overcommitting to significant, risky rebuilds. We focus on clarity and coordination: what to do first, who owns what, which tools or vendors are needed, and how to measure progress. When implementation requires specialist skills, we bring qualified professionals and keep the work on track through clear governance and milestones.", "Sustainability support is delivered with vetted specialists and partner firms. TT Solutions leads scoping, coordination, and structured reporting to ensure outcomes are measurable and on track."], // .u030, .u031
      summary: ["A focused roadmap, the right specialists, and consistent program management,", "so transformation stays realistic and deliverable."], // .u033
    },
    who: {
      title: "Who This Is For", // .u034
      lead: "If you recognize yourself here, this service is a strong fit.", // .u035
      audiences: [
        { name: "SMEs Modernizing Legacy Systems", marks: ["Legacy tools and manual workflows are slowing the business down", "You need a realistic modernization plan without a risky \"big rebuild\"", "You want a controlled path to cloud, better tooling, and clearer operations"] }, // .u036–u042
        { name: "Teams with Scattered Data and Unclear Reporting", marks: ["Key metrics live across spreadsheets, tools, and departments", "Leadership needs consistent KPI visibility and a single source of truth", "You want lightweight reporting foundations before investing in heavy systems"] }, // .u043–u049
        { name: "Organizations Working with Vendors or Cross-Team Delivery", marks: ["Multiple vendors or internal teams drive critical parts of delivery", "You need clearer scope, milestones, and accountability to avoid rework", "You want independent oversight and structured weekly progress reporting"] }, // .u050–u056
        { name: "Companies Under Sustainability Reporting Pressure (Partner-led)", marks: ["Customers, partners, or leadership ask for sustainability or emissions visibility", "You need help scoping the work and aligning the right specialist partners", "You want measurable progress tracking and documentation, led by TT coordination"] }, // .u057–u063
      ],
      notFit: ["Good to know:", "This is not the right fit if you already have a mature in-house transformation function (architecture, data governance, security leadership) and only need extra hands for implementation."], // .u064
    },
    what: {
      title: "What We Do", // .u065
      lead: "We bring structure to transformation work, so decisions are clear, delivery stays controlled, and progress is visible week to week.", // .u066
      steps: [
        { n: "1", title: "Assess & Define the Roadmap", items: ["Current-state review: systems, data, workflows, constraints", "Priority outcomes and scope boundaries (what is in, what is out)", "90-day action plan plus a phased roadmap with milestones and owners", "Risk and dependency mapping so surprises are reduced early"] }, // .u067–u076
        { n: "2", title: "Run Delivery and Coordinate Vendors", items: ["Vendor and specialist coordination when implementation is needed", "Practical scoping, milestone definitions, and acceptance criteria", "Weekly delivery cadence: status, risks, decisions, and next steps", "Scope control to prevent drift, rework, and \"black box\" delivery"] }, // .u077–u086
        { n: "3", title: "Build Data and Reporting Foundations", items: ["Define a practical KPI set aligned with business goals", "Map data sources and ownership (who provides what, when)", "Set up lightweight reporting routines and templates that teams actually use", "Establish a single version of truth for leadership visibility"] }, // .u087–u096
        { n: "4", title: "Sustainability Support (Partner-led)", items: ["Scope sustainability needs and translate them into a clear work plan", "Align vetted specialists and partner firms based on the requirement", "Run coordination and structured reporting across stakeholders", "Track progress with measurable outcomes and documented deliverables"] }, // .u097–u106
      ],
      outcome: "We turn scattered initiatives into a clear plan, accountable execution, and leadership-ready visibility without overcommitting to heavy rebuilds.", // .u107
    },
    proof: { quote: 'TT Solutions helped us zoom out, figure out what was actually slowing us down, and pick a direction with a few solid scenarios.', attribution: 'Founder, Camila Garcia', org: 'Purple Microgreens', tag: 'Operations turnaround' } /* home.testimonial-3 (TASLAK: the sentence) */,
    deliverables: {
      title: "What You Get", // .u108
      lead: "A clear set of documents, decisions, and operating rhythm that keeps transformation controlled, measurable, and easy to manage across teams and vendors.", // .u109
      coreTitle: "Core deliverables (typical)", // .u110
      core: [
        { name: "Current-State Brief", contents: ["systems", "data", "workflows", "key constraints"] }, // .u112
        { name: "90-Day Action Plan", contents: ["quick wins", "sequencing", "owners", "priorities"] }, // .u114
        { name: "Phased Roadmap", contents: ["milestones", "dependencies", "realistic timeline ranges"] }, // .u116
        { name: "Governance Kit", contents: ["RACI", "decision log", "weekly cadence", "reporting template"] }, // .u118
        { name: "Vendor Scope Pack", contents: ["scope boundaries", "evaluation criteria", "checkpoints"] }, // .u120
        { name: "KPI & Reporting Pack", contents: ["KPI definitions", "data owners", "lightweight reporting flow"] }, // .u122
      ],
      addonsTitle: "Optional add-ons (as needed)", // .u123
      addons: [
        { name: "Implementation Support (Monthly)", contents: "delivery cadence, vendor coordination, progress reporting" }, // .u125
        { name: "Tooling Setup Support", contents: "basic dashboards, workflow setup, reporting routines" }, // .u127
        { name: "Security Baseline Support", contents: "access model, core policies, readiness checklist" }, // .u129
        { name: "AI Pilot Planning", contents: "use-case selection, pilot scope, vendor coordination" }, // .u131
        { name: "Sustainability Support (Partner-led)", contents: "scope definition, specialist alignment, progress tracking" }, // .u133
      ],
      note: ["Deliverables are adapted to your stage, budget, and timeline, with clear scope and written decisions to avoid surprises.", "When specialized implementation is required, we coordinate qualified specialists and keep delivery controlled with clear scope and checkpoints."], // .u134, .u135 (line breaks dropped)
    },
    how: {
      title: "How We Work", // .u136
      lead: "A lean, structured delivery approach designed for founders and growing teams.", // .u137
      phases: [
        { n: "01", title: "Assess", text: "We start by understanding your goals, constraints, and current situation through in-depth consultations to capture your unique requirements." }, // .u138–u140
        { n: "02", title: "Define", text: "We agree on scope, priorities, success metrics, and the plan, ensuring alignment with your vision and objectives." }, // .u141–u143
        { n: "03", title: "Execute", text: "We run the plan, remove blockers, and keep stakeholders aligned through transparent communication and measurable results." }, // .u144–u146
        { n: "04", title: "Stabilize & Handover", text: "We finalize documentation, share the playbook, and run a handover session, so your team can operate the system without us." }, // .u147–u149
      ],
      note: "We keep scope realistic. If specialized needs arise, we bring in trusted specialists project-based.", // .u150
    },
    engagement: {
      title: "Engagement Options", // .u151
      lead: "Choose the format that fits your stage.", // .u152
      options: [
        { name: "Strategy Sprint", span: "1–2 weeks", text: "Best when you need clarity fast. We define MVP scope, priorities, and a realistic execution plan." }, // .u153–u155
        { name: "Execution Support", span: "4–8+ weeks", text: "We stay involved during delivery. We guide key decisions, coordinate vendors, and keep the build on track." }, // .u156–u158
        { name: "Virtual CTO Add-on & Advisory", span: "", text: "For non-technical founders who need ongoing guidance on architecture, vendor management, and security basics." }, // .u159–u161
      ],
      note: "All engagements start with a short discovery meeting to clarify scope, timeline, and expectations.", // .u162
    },
    faq: 'transformation',
    often: ['s04', 's02'], // plan §10.2 (TASLAK)
  },
];

/** the contact form with the context a service page carries (plan §6.4: the reason “Request Consultation” chosen,
 *  contact.u021, and the service it came from); the contact page (step 6) reads them */
export const consultHref = (slug: string) => `/contact?reason=consultation&service=${slug}`;
