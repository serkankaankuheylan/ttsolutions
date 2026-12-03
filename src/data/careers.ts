/**
 * Careers, /careers (TASARIM.md §15): every text verbatim from site-audit/content/pages/careers.md (ids in the
 * comments). The closing call is data/pages.ts `careers`.
 */

export const careers = {
  title: "Careers at TT Solutions", // careers.u017
  lead: "Build your future with a team that values clarity, ownership, and execution.", // careers.u018
  text: "We collaborate with founders and operators across technology and delivery. If you enjoy turning ambiguity into structured progress, we would like to hear from you.", // careers.u019
  board: {
    title: "Current Openings", // careers.u020
    /** the board's column heads (§15: role, place, kind). TASLAK: new short words (TASARIM.md §19) */
    heads: ['Role', 'Location', 'Type'] as [string, string, string],
    empty: "No current openings right now.", // careers.u022
    text: "We are not actively hiring today, but we are always open to meeting strong professionals. Send your CV and a short message about what you do best and what you are looking for.", // careers.u023
    // to the contact form with the career reason chosen (its file field comes forward): data/contact.ts reasonKeys
    apply: { label: "Send a spontaneous application", href: '/contact?reason=career' }, // careers.u024
    // the live page sends this to /#services; the catalogue is in the menu now (TASARIM.md §6.1)
    explore: { label: "Explore our services", href: '/services' }, // careers.u025
  },
  why: {
    title: "Why work with TT Solutions?", // careers.u026
    lead: "Small team, senior-level ownership, and clear communication. You will work close to decision-makers and contribute to real outcomes.", // careers.u027
    items: [
      { name: "Senior ownership", text: "You will work directly with founders and operators. Less bureaucracy, more responsibility." }, // careers.u029–u030
      { name: "High-impact work", text: "We focus on projects where structure and delivery matter: execution, transformation, and advisory with measurable outcomes." }, // careers.u032–u033
      { name: "Flexible collaboration", text: "Remote-first by default. We optimize for outcomes, not office time." }, // careers.u035–u036
      { name: "Clarity and standards", text: "We value clear writing, clean processes, and predictable delivery cadence." }, // careers.u038–u039
    ],
  },
};
