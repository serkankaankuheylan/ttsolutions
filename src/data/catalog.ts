/**
 * The service catalog, /services (TASARIM.md §9): every text verbatim from site-audit/content/pages/services.md (the
 * id after each string is its inventory id). What the plan adds is marked. Each service's code, short name and
 * one-line description come from data/site.ts; its promise, “Who This Is For” and not-a-fit sentence from its own
 * page's data (data/services.ts), so the catalog and the six pages never disagree.
 */
import type { ServicePage } from './services';

export interface CatalogSheet {
  object: ServicePage['object'];
  /** the service page's address under /services */
  slug: string;
  /** the sheet's anchor: the live page's own (its sub-menu, services.u017–u022), so old links still land */
  anchor: string;
  name: string;
  intro: string;
  learnMore: { label: string; href: string };
  offerTitle: string;
  offers: [string, string, string, string];
}

export const catalog = {
  cover: {
    title: "Our Services", // services.u027
    lead: "Comprehensive solutions designed to drive your business forward", // services.u028
  },
  sheets: [
    {
      object: "s01",
      slug: "startup-execution",
      anchor: "startup-execution", // services.u017
      name: "0-to-1 Startup Execution", // services.u030
      intro: "Starting a business from scratch requires more than just a great idea; it demands a rigorous operational foundation. Our 0-to-1 execution service bridges the gap between vision and reality. We work alongside founders to de-risk their concepts, validate market fit, and build the organizational infrastructure needed for long-term growth. From financial modeling to setting up the first recruitment processes, we ensure your startup is built on a solid, scalable, and professional ground.", // services.u031
      learnMore: { label: "Learn More", href: "/services/startup-execution" }, // services.u032
      offerTitle: "What We Offer", // services.u033
      offers: ["Business Modeling & Strategy", "Investability & Pitch Decks", "MVP Roadmap Strategy", "Operational Setup"], // services.u035, u037, u039, u041
    },
    {
      object: "s02",
      slug: "virtual-cto",
      anchor: "cto-it", // services.u018
      name: "Virtual CTO & IT Advisory", // services.u043
      intro: "For many organizations, technology remains a black box. We act as your trusted technology partner, translating complex IT requirements into clear business objectives. Whether you are building your first app or modernizing legacy systems, we provide the leadership needed to manage software vendors, secure your digital assets, and choose the right tech stack. Our goal is to ensure that technology serves your business goals, not the other way around.", // services.u044
      learnMore: { label: "Learn More", href: "/services/virtual-cto" }, // services.u045 (the live page links to /services/cto-it, a page that does not exist: §9.2)
      offerTitle: "What We Offer", // services.u046
      offers: ["Vendor & Outsourcing Management", "Technical Feasibility & Architecture", "Cybersecurity & Data Strategy", "IT Infrastructure Oversight"], // services.u048, u050, u052, u054
    },
    {
      object: "s03",
      slug: "growth-market",
      anchor: "growth-market", // services.u019
      name: "Strategic Growth & Market Entry", // services.u056
      intro: "Growth is never accidental; it is the result of strategic planning and market intelligence. We help established businesses identify their next frontier, whether that means a new country or a new customer segment. By analyzing local market dynamics and competitor weaknesses, we craft entry strategies that minimize risk and maximize impact. We don't just offer a map; we provide the operational roadmap to ensure your expansion is both profitable and sustainable.", // services.u057
      learnMore: { label: "Learn More", href: "/services/growth-market" }, // services.u058
      offerTitle: "What We Offer", // services.u059
      offers: ["International Market Entry", "Go-to-Market (GTM) Strategy", "Competitor Intelligence", "Performance Metrics & KPI Setting"], // services.u061, u063, u065, u067
    },
    {
      object: "s04",
      slug: "pmo",
      anchor: "pmo", // services.u020
      name: "Project Management Office (PMO)", // services.u069
      intro: "Large-scale projects often fail due to fragmented management and lack of oversight. Our PMO service provides the discipline and structure needed to bring order to complexity. We act as the central hub of your project, coordinating between departments and external partners to ensure that every milestone is met. By focusing on rigorous risk assessment and resource optimization, we turn ambitious plans into successful completions.", // services.u070
      learnMore: { label: "Learn More", href: "/services/pmo" }, // services.u071
      offerTitle: "What We Offer", // services.u072
      offers: ["End-to-End Execution", "Resource & Budget Optimization", "Risk & Crisis Management", "Quality Assurance Oversight"], // services.u074, u076, u078, u080
    },
    {
      object: "s05",
      slug: "corporate-proxy",
      anchor: "corporate-proxy", // services.u021
      name: "Corporate Representation & Proxy", // services.u082
      intro: "In the global business landscape, presence is everything. However, business owners cannot be everywhere at once. We offer a unique 'proxy' service, where we step in as an extension of your company to manage high-level representations. From managing a booth at a tech fair in the US to navigating a complex tender process in Europe, we protect your interests, build professional networks, and ensure your company maintains a powerful presence in critical global arenas.", // services.u083
      learnMore: { label: "Learn More", href: "/services/corporate-proxy" }, // services.u084
      offerTitle: "What We Offer", // services.u085
      offers: ["Event & Trade Fair Representation", "Tender & Bid Management", "Commercial Proxy & Negotiation", "Local Market Liaison"], // services.u087, u089, u091, u093
    },
    {
      object: "s06",
      slug: "transformation",
      anchor: "transformation", // services.u022
      name: "Digital Transformation & Sustainability", // services.u095
      intro: "The future of business is digital and green. We help companies navigate the twin transitions of technology and sustainability. Whether it's upgrading old systems to improve efficiency or aligning your fleet operations with new environmental regulations (like the Green Deal), we provide the strategic foresight needed to stay ahead. We ensure your business is not just keeping up with the world, but leading the way in innovation and responsible growth.", // services.u096
      learnMore: { label: "Learn More", href: "/services/transformation" }, // services.u097
      offerTitle: "What We Offer", // services.u098
      offers: ["Digital Transformation Strategy", "Green Transformation & Compliance", "Legacy System Modernization", "Innovation Consulting"], // services.u100, u102, u104, u106
    },
  ] as CatalogSheet[],
  how: {
    title: "How We Work", // services.u107
    lead: "A lean, structured delivery approach designed for founders and growing teams.", // services.u108
    phases: [
      { n: "01", title: "Assess", text: "We start by understanding your goals, constraints, and current situation through in-depth consultations to capture your unique requirements." }, // services.u109–u111
      { n: "02", title: "Define", text: "We agree on scope, priorities, success metrics, and the plan, ensuring alignment with your vision and objectives." }, // services.u112–u114
      { n: "03", title: "Execute", text: "We run the plan, remove blockers, and keep stakeholders aligned through transparent communication and measurable results." }, // services.u115–u117
      { n: "04", title: "Stabilize & Handover", text: "We finalize documentation, share the playbook, and run a handover session, so your team can operate the system without us." }, // services.u118–u120
    ],
    note: "We keep scope realistic. If specialized needs arise, we bring in trusted specialists project-based.", // services.u121
  },
  engagement: {
    title: "Engagement Options", // services.u122
    lead: "Choose the format that fits your stage.", // services.u123
    options: [
      { name: "Strategy Sprint", span: "1–2 weeks", text: "Best when you need clarity fast. We define MVP scope, priorities, and a realistic execution plan." }, // services.u124–u126 (its span without the brackets)
      { name: "Execution Support", span: "4–8+ weeks", text: "We stay involved during delivery—guiding decisions, coordinating vendors, and keeping the build on track." }, // services.u127–u129
      { name: "Virtual CTO Add-on & Advisory", span: '', text: "For non-technical founders who need ongoing guidance on architecture, vendor management, and security basics." }, // services.u130–u132 (two h3s joined, as in the menu: TASARIM.md §19.41)
    ],
    note: "All engagements start with a short discovery meeting to clarify scope, timeline, and expectations.", // services.u133
  },
  /** “Which for whom” (§9.3): one row per service, its columns from the inventory (the service's one-line
   *  description from the site map, its page's “Who This Is For” names and its not-a-fit sentence). The heads: the
   *  service pages' own heading (.u033) and the page's (services.u027); the six sentences all begin “This is not the
   *  right fit if”, so the column carries those words once and each cell goes on with its sentence (TASLAK: §19). */
  fit: {
    title: 'Who This Is For', // services-*.u033
    heads: ['Our Services', 'Who This Is For', 'This is not the right fit if…'], // services.u027, services-*.u033, services-*.u063 (its opening words)
    notFitLead: 'This is not the right fit if ',
    /** the real answer that tells the three most confused services apart (S—05's FAQ, services-corporate-proxy.u175):
     *  its three sentences, one per service */
    apart: {
      q: 'How is this different from Strategic Growth or PMO?',
      parts: [
        { object: 's03', text: 'Strategic Growth focuses on market entry strategy, positioning, and go-to-market planning.' },
        { object: 's04', text: 'PMO focuses on internal delivery systems and execution governance.' },
        { object: 's05', text: 'Corporate Representation & Proxy focuses on external presence: representing you on the ground, managing stakeholders, and converting real-world interactions into measurable progress.' },
      ] as { object: ServicePage['object']; text: string }[],
    },
  },
};
