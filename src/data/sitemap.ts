/**
 * The site map, /site-map (TASARIM.md §16): every text verbatim from site-audit/content/pages/site-map.md (ids in the
 * comments): one root, three branches, every page at their tips with its one-line description. Two pages the live
 * site does not have stand in it too, each with its own sentence (TASLAK: TASARIM.md §19): How We Work, and the
 * service catalogue as the Services branch's own link. Every link a real address of the new site.
 */

export interface MapLeaf {
  name: string;
  href: string;
  text: string;
}

export const siteMap = {
  title: "Sitemap", // site-map.u017
  lead: "Quick navigation to all pages on our website.", // site-map.u018
  note: "Browse all pages organized by category. Click any link to navigate directly to that page.", // site-map.u020
  /** the root: the site's own address (privacy-policy.u036) */
  root: 'ttsolutionsintl.com',
  branches: [
    {
      name: "Company", // site-map.u021
      leaves: [
      { name: "Home", href: "/", text: "Welcome to TT Solutions" }, // site-map.u022–u023
      { name: "About Us", href: "/about", text: "Learn about our team and approach" }, // site-map.u024–u025
      { name: 'How We Work', href: '/how-we-work', text: 'A lean, structured delivery approach designed for founders and growing teams.' }, // the menu's name and the page's sentence (services.u107–u108): new in the map
      { name: "Contact", href: "/contact", text: "Get in touch with us" }, // site-map.u026–u027
      { name: "Blog", href: "/blog", text: "Insights and updates" }, // site-map.u028–u029
      { name: "Careers", href: "/careers", text: "Join our team" }, // site-map.u030–u031
      ] as MapLeaf[],
    },
    {
      name: "Services", // site-map.u032
      // the branch's own link: the catalogue, with its own sentence (services.u028): new in the map
      head: { href: '/services', text: 'Comprehensive solutions designed to drive your business forward' },
      leaves: [
      { name: "0-to-1 Startup Execution", href: "/services/startup-execution", text: "Launch your startup with structured execution" }, // site-map.u033–u034
      { name: "Virtual CTO & IT Advisory", href: "/services/virtual-cto", text: "Senior technical leadership on demand" }, // site-map.u035–u036
      { name: "Strategic Growth & Market Entry", href: "/services/growth-market", text: "Expand into new markets with confidence" }, // site-map.u037–u038
      { name: "Project Management Office (PMO)", href: "/services/pmo", text: "Structured delivery and governance" }, // site-map.u039–u040
      { name: "Corporate Representation & Proxy", href: "/services/corporate-proxy", text: "Local representation for global companies" }, // site-map.u041–u042
      { name: "Digital Transformation & Sustainability", href: "/services/transformation", text: "Modernize operations and systems" }, // site-map.u043–u044
      ] as MapLeaf[],
    },
    {
      name: "Legal", // site-map.u045
      leaves: [
      { name: "Privacy Policy", href: "/privacy-policy", text: "How we handle your data" }, // site-map.u046–u047
      { name: "Cookie Policy", href: "/cookie-policy", text: "Our use of cookies" }, // site-map.u048–u049
      ] as MapLeaf[],
    },
  ] as { name: string; head?: { href: string; text: string }; leaves: MapLeaf[] }[],
  help: {
    title: "Need help finding something?", // site-map.u050
    text: "If you cannot find what you are looking for, feel free to contact us directly.", // site-map.u051
    action: { label: "Contact Us", href: "/contact" }, // site-map.u052
  },
};
