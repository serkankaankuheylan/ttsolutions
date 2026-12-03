/**
 * Every page of the site (TASARIM.md §6.1): its id (`<html data-page>`, matched by page scripts), address, browser
 * title and meta description, and the closing call it ends with (§7.3).
 *
 * Titles: the page's own name as the inventory gives it (its H1, or its name in the menu and footer), then
 * “ — TT Solutions” (TASLAK: the title pattern is new; TASARIM.md §19). The home page keeps the tagline.
 * Descriptions: each page's own opening sentence, verbatim (the live site gives every page the same title and
 * description, §19.18). Where that sentence is very short, the page's next sentence that keeps the whole within the
 * 160 characters a search result shows joins it; where it is longer than that, its first sentence (step 8: the
 * table for TT's approval is TASARIM.md §19 item 59). Inventory ids in the comments.
 */
import { cta } from './site';

export interface Closing {
  /** the page's own closing heading, verbatim, in its two tones: the parts joined by a space are the heading (the
   *  first part bright, the second soft, TASARIM.md §3.2; which words go where is a typographic choice) */
  title: [string] | [string, string];
  /** the sentence under it (verbatim) */
  lead: string;
  /** the button (verbatim) */
  action: { label: string; href: string };
}

export interface PageMeta {
  id: string;
  path: string;
  title: string;
  description: string;
  /** the call at the end of the page, before the footer (none on Contact: the page itself is the call) */
  closing?: Closing;
}

const SUFFIX = ' — TT Solutions'; // TASLAK: the title pattern

/** the button every closing call carries (about.u255 and the six service pages, “Request a free consultation”) */
const consult = { label: 'Request a free consultation', href: cta.href };

export const pages = {
  home: {
    id: 'home',
    path: '/',
    title: 'TT Solutions — Strategy • Delivery • Execution', // home.u019
    description: 'We help founders and SMEs plan, prioritize, and deliver with clear scope and measurable outcomes.', // home.u021
    // TASARIM.md §8.9: the home page closes with the About page's closing (proposed in place of “Ready to Transform
    // Your Business?”, home.u101); placed on the page in step 3 of the build
    closing: {
      title: ["Let's align scope", 'and create momentum'], // about.u253
      lead: 'Tell us your goal, constraints, and timeline. We will propose a clear next step.', // about.u254
      action: consult, // about.u255
    },
  },
  services: {
    id: 'services',
    path: '/services',
    title: 'Our Services' + SUFFIX, // services.u027
    description: 'Comprehensive solutions designed to drive your business forward', // services.u028
    closing: {
      title: ['Interested in', 'Our Services?'], // services.u147
      lead: "Let's discuss how we can help your business succeed", // services.u148
      action: consult, // services.u149
    },
  },
  'service-startup-execution': {
    id: 'service-startup-execution',
    path: '/services/startup-execution',
    title: '0-to-1 Startup Execution' + SUFFIX, // services-startup-execution.u026
    description: 'Turn your idea into a real, launch-ready business with a clear plan, the right team, and structured execution.', // services-startup-execution.u027, its first sentence (the whole is 167 characters)
    closing: {
      title: ['Ready to start?'], // services-startup-execution.u180
      lead: "Let's review your idea, current stage, and what a realistic first launch looks like.", // .u181
      action: consult, // .u182
    },
  },
  'service-virtual-cto': {
    id: 'service-virtual-cto',
    path: '/services/virtual-cto',
    title: 'Virtual CTO & IT Advisory' + SUFFIX, // services-virtual-cto.u026
    description: 'Senior technical leadership without hiring a full-time CTO. We provide the technical direction, clarity, and oversight you need to move fast with confidence.', // services-virtual-cto.u027 + the second sentence of .u032
    closing: {
      title: ['Need Virtual CTO', 'Support?'], // services-virtual-cto.u170
      lead: 'Get senior technical direction and delivery oversight without hiring a full-time CTO.', // .u171
      action: consult, // .u172
    },
  },
  'service-growth-market': {
    id: 'service-growth-market',
    path: '/services/growth-market',
    title: 'Strategic Growth & Market Entry' + SUFFIX, // services-growth-market.u026
    description: 'Grow into the right markets with a clear strategy, the right positioning, and a practical execution plan.', // services-growth-market.u027
    closing: {
      title: ['Planning a market entry', 'or growth push?'], // services-growth-market.u177
      lead: "Let's define the right segment, sharpen your positioning, and build a practical go-to-market plan you can execute.", // .u178
      action: consult, // .u179
    },
  },
  'service-pmo': {
    id: 'service-pmo',
    path: '/services/pmo',
    title: 'Project Management Office (PMO)' + SUFFIX, // services-pmo.u026
    description: 'Deliver projects on time, on budget, and with full visibility.', // services-pmo.u027
    closing: {
      title: ['Stop guessing.', 'Start delivering with confidence.'], // services-pmo.u157
      lead: 'Book a discovery meeting, and we will map your active initiatives, identify what is blocking delivery, and propose a lightweight PMO setup that fits your team.', // .u158
      action: consult, // .u159
    },
  },
  'service-corporate-proxy': {
    id: 'service-corporate-proxy',
    path: '/services/corporate-proxy',
    title: 'Corporate Representation & Proxy' + SUFFIX, // services-corporate-proxy.u026
    description: 'Be present where it matters, without being everywhere. We step in as an extension of your company, representing your interests professionally and consistently.', // services-corporate-proxy.u027 + the first sentence of .u030
    closing: {
      title: ['Need someone you trust', 'to represent you on the ground?'], // services-corporate-proxy.u177
      lead: 'Tell us where you need presence and what outcome you want. We will define the scope and boundaries, align on a clear plan, and then execute with structured reporting.', // .u178
      action: consult, // .u179
    },
  },
  'service-transformation': {
    id: 'service-transformation',
    path: '/services/transformation',
    title: 'Digital Transformation & Sustainability' + SUFFIX, // services-transformation.u026
    description: 'Bring structure to your digital change and turn plans into execution.', // services-transformation.u027
    closing: {
      title: ['Ready to bring structure', 'to your transformation work?'], // services-transformation.u176
      lead: 'Tell us what change you need and what outcome you want. We will define the scope and boundaries, align the right people, and drive progress with structured reporting.', // .u177
      action: consult, // .u178
    },
  },
  'how-we-work': {
    id: 'how-we-work',
    path: '/how-we-work',
    title: 'How We Work' + SUFFIX, // services.u107 (the new page takes the section's name, TASARIM.md §11)
    description: 'A lean, structured delivery approach designed for founders and growing teams.', // services.u108
    // §11.6: the closing of How We Work is not set by the inventory yet: the About closing until it is decided
    closing: {
      title: ["Let's align scope", 'and create momentum'], // about.u253
      lead: 'Tell us your goal, constraints, and timeline. We will propose a clear next step.', // about.u254
      action: consult, // about.u255
    },
  },
  about: {
    id: 'about',
    path: '/about',
    title: 'About TT Solutions', // about.u018 (it already names the company)
    description: 'A senior, founder-led consultancy that turns strategy into delivery with clear governance and measurable outcomes.', // about.u019
    closing: {
      title: ["Let's align scope", 'and create momentum'], // about.u253
      lead: 'Tell us your goal, constraints, and timeline. We will propose a clear next step.', // about.u254
      action: consult, // about.u255
    },
  },
  blog: {
    id: 'blog',
    path: '/blog',
    title: 'Insights & Updates' + SUFFIX, // blog.u017
    description: 'Practical, field-tested lessons on execution, strategy, and structured delivery.', // blog.u018
  },
  // an article (pages/blog/[slug].astro passes its own title and description; this entry gives it its page id)
  'blog-post': {
    id: 'blog-post',
    path: '/blog',
    title: 'Insights & Updates' + SUFFIX, // blog.u017
    description: 'Practical, field-tested lessons on execution, strategy, and structured delivery.', // blog.u018
  },
  careers: {
    id: 'careers',
    path: '/careers',
    title: 'Careers at TT Solutions', // careers.u017
    description: 'Build your future with a team that values clarity, ownership, and execution. We collaborate with founders and operators across technology and delivery.', // careers.u018 + the first sentence of .u019
    closing: {
      title: ['Spontaneous application'], // careers.u040
      lead: 'Send your CV and a short note. If there is a fit, we will reach out to discuss next steps.', // careers.u041
      action: { label: 'Get in touch', href: '/contact' }, // careers.u042
    },
  },
  contact: {
    id: 'contact',
    path: '/contact',
    title: 'Contact' + SUFFIX, // the menu's name for it (the page's H1 is “Let's discuss your next move.”, contact.u017)
    description: 'Tell us what you need. We respond within 1 business day and share a discovery meeting link.', // contact.u018
  },
  'privacy-policy': {
    id: 'privacy-policy',
    path: '/privacy-policy',
    title: 'Privacy Policy' + SUFFIX, // privacy-policy.u017
    description: 'This Privacy Policy describes Our policies and procedures on the collection, use and disclosure of Your information when You use the Service and tells You about Your privacy rights and how the law protects You.', // privacy-policy.u019
  },
  'cookie-policy': {
    id: 'cookie-policy',
    path: '/cookie-policy',
    title: 'Cookie Policy' + SUFFIX, // cookie-policy.u017
    description: 'This Cookie Policy explains what Cookies are and how We use them.', // cookie-policy.u019 (its first sentence)
  },
  'site-map': {
    id: 'site-map',
    path: '/site-map',
    title: 'Sitemap' + SUFFIX, // site-map.u017
    description: 'Quick navigation to all pages on our website. Browse all pages organized by category.', // site-map.u018 + the first sentence of .u020
  },
  '404': {
    id: '404',
    path: '/404',
    title: '404: This page could not be found.' + SUFFIX, // _404.u017 + _404.u018
    description: 'This page could not be found.', // _404.u018
  },
} satisfies Record<string, PageMeta>;

export type PageId = keyof typeof pages;
