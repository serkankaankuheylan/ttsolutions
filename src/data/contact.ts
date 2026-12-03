/**
 * Contact (`/contact`, TASARIM.md §13): the page's words, from the inventory word for word (contact.u017–u094; the
 * form's states and its JavaScript-only sentences: site-audit/content/js-only-strings.json) unless marked TASLAK.
 * The form's fields, their order, names, limits, options (their values the live site's codes) and sentences are the
 * live site's (14 fields, 2 hidden traps), and so is what it sends (scripts/contact/form.ts; the live form's code:
 * site-audit/technical/source/js/4f40abf38c1cbc94.js). Its endpoint is set at build time (`PUBLIC_CONTACT_ENDPOINT`).
 */
import { faq } from './faq';
import { footer } from './site';

export { countriesFirst, countriesRest } from './countries';

/**
 * Where the form is sent. Set at build time only (never from the page's address): `PUBLIC_CONTACT_ENDPOINT`. The
 * live site's backend takes `POST /api/contact` with a JSON body (the same origin as the page): for the published
 * site, `PUBLIC_CONTACT_ENDPOINT=/api/contact` (another origin: its full address, and it must allow this origin).
 * Empty: the form still works up to sending (fields, checks, the slip), and sending ends in the site's own failure
 * sentence, with nothing sent and nothing lost (scripts/contact/form.ts).
 */
export const contactEndpoint: string = (import.meta.env.PUBLIC_CONTACT_ENDPOINT as string | undefined) ?? '';

/**
 * How another page prepares the form: `/contact?reason=<key>` selects the reason (the keys below, or the reason's own
 * code). `career` also brings the file field forward (the careers page, step 7). The service pages add
 * `&service=<slug>` (data/services.ts consultHref): kept in the address, not sent (the live backend takes no such
 * field; TASARIM.md §19, item 55).
 */
export const reasonKeys: Record<string, string> = {
  consultation: 'consultation',
  career: 'career',
  project: 'new-project',
  partnership: 'partnership',
  support: 'support',
  information: 'general',
  job: 'job-application',
};

export const contactHero = {
  title: "Let's discuss your next move.", // contact.u017
  lead: 'Tell us what you need. We respond within 1 business day and share a discovery meeting link.', // contact.u018 (its line break dropped)
};

export const form = {
  title: 'Send Us a Message', // contact.u019
  /** the three groups the fourteen fields are shown in, in their own order (TASARIM.md §13.2; TASLAK: new short names) */
  groups: ['About you', 'Your company', 'Your inquiry'],
  reason: {
    label: 'Select the Reason for Your Inquiry*', // u020
    placeholder: 'Select Reason',
    // u021; each with the live form's value
    options: [['general', 'General Information Request'], ['new-project', 'New Project Inquiry'], ['consultation', 'Request Consultation'], ['partnership', 'Partnership Opportunity'], ['support', 'Technical Support'], ['career', 'Career Inquiry'], ['job-application', 'Job Application'], ['other', 'Other']] as [string, string][],
  },
  firstName: { label: 'First Name*', placeholder: 'First Name', max: 50 }, // u022, u023
  lastName: { label: 'Last Name*', placeholder: 'Last Name', max: 50 }, // u024, u025
  email: { label: 'Email*', placeholder: 'your.email@example.com' }, // u026, u027
  phone: { label: 'Phone', placeholder: '+1 (234) 567-8900' }, // u028, u029
  company: { label: 'Company*', placeholder: 'Company Name', max: 100 }, // u030, u031
  position: {
    label: 'Position', // u034
    placeholder: 'Select Position',
    // u035; each with the live form's value
    options: [['ceo', 'CEO / Founder'], ['cto', 'CTO / Technical Director'], ['manager', 'Manager'], ['developer', 'Developer'], ['consultant', 'Consultant'], ['other', 'Other']] as [string, string][],
  },
  location: { label: 'Location*', placeholder: 'Select Country' }, // u036, u037
  state: { label: 'State/Province or City', placeholder: 'e.g., California, Dubai, Istanbul', max: 50 }, // u038, u039
  inquiry: { label: 'Your Inquiry or Comments', placeholder: 'Tell us more about your project or inquiry...', max: 1000 }, // u040, u041 (u042: the count)
  file: {
    label: 'Attach File (Optional)', // u043
    hint: 'Upload your CV, portfolio, or relevant document', // u044
    accept: '.pdf,.doc,.docx,.txt,.jpg,.jpeg,.png', // u045
    note: 'Accepted: PDF, Word, Text, Images • Max 5MB', // u046
    remove: 'Remove', // contact.form-file-valid-*.a04 (“✕ Remove”)
    maxBytes: 5 * 1024 * 1024,
    /** the kinds the live form takes (by the file's type, as it checks) */
    types: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain', 'image/jpeg', 'image/png'],
  },
  heard: {
    label: 'How did you hear about TT Solutions?*', // u047
    placeholder: 'Select an Option',
    // u048; each with the live form's value
    options: [['event', 'Event & Conference'], ['client', 'Client Reference'], ['partner', 'Business Partner'], ['linkedin', 'LinkedIn'], ['search', 'Search'], ['social', 'Social Network'], ['other', 'Other']] as [string, string][],
    other: { placeholder: 'Please Specify (Optional)', max: 100 }, // u049
  },
  consent: {
    // u050/u051 (the Privacy Policy and the Cookie Policy are links to their pages)
    before: 'I consent to TT Solutions processing my personal information as set out in the ',
    privacy: 'Privacy Policy',
    and: ' and ',
    cookies: 'Cookie Policy',
    after: " and that, given the global nature of TT Solutions' business, such processing may take place outside of my home jurisdiction. *",
  },
  required: '* Indicates required fields', // u052
  send: 'Send Message', // u053
  sending: 'Sending...', // js-only
  after: 'We respond within 1 business day and share a link to schedule a short intro meeting.', // u054
  /** without script the form cannot send (the backend takes JSON only): said where the button is (TASLAK) */
  nojs: 'Sending this form needs JavaScript. You can also call us directly:',
  errors: {
    reason: 'Please select a reason for your inquiry', // contact.form-validation-empty.*.a01
    firstName: 'First name is required', // a02
    lastName: 'Last name is required', // a03
    email: 'Email is required', // a04
    emailFormat: 'Please enter a valid email address', // contact.form-validation-email.*.a01
    company: 'Company name is required', // a05
    location: 'Please select your country', // a06
    heard: 'Please tell us how you heard about TT Solutions', // a07
    consent: 'You must consent to our Privacy Policy to proceed', // a08
    summary: 'Please fill in all required fields correctly before submitting.', // a10
    fileType: 'Only PDF, Word, Text, and Image files are allowed', // contact.form-file-wrong-type-zip.*.a01
    fileSize: 'File size must be less than 5MB', // contact.form-file-too-large-*.a01
  },
  sent: {
    title: 'Message sent successfully!', // js-only
    text: "We've received your inquiry and will respond within 24 hours. Please check your email for confirmation.", // js-only
  },
  // as the live form: the text is one sentence, the server's own (`error`) or the site's for the case; only when there
  // is none, “Please try again later or contact us directly.”
  failed: {
    title: 'Error sending message', // js-only
    text: 'Please try again later or contact us directly.', // js-only (no text at all: here, no endpoint set)
    busy: 'Too many requests. Please try again later.', // js-only (HTTP 429, no text of the server's own)
    status: 'Failed to send message', // js-only (another error status, no text of the server's own)
    network: 'An unexpected error occurred. Please try again.', // js-only (the request itself failed, or no answer in 30 s)
  },
};

/** The panel beside the form: what happens after (the site's rail of next steps), the meeting, the NDA, the slip */
export const panel = {
  meeting: 'A 30-minute discovery meeting to assess fit and outline options. No sales pitch, just clarity.', // about.u256
  nda: 'If your request involves confidential data, we can sign an NDA before reviewing detailed documents.', // contact FAQ (NDA), its second sentence
  /** the request slip (a glass document): its name and its rows' keys (TASLAK: “Inquiry”, “Reason”, “Name”; Company
   *  and Location are the fields' own labels) */
  slip: { name: 'Inquiry', rows: { reason: 'Reason', name: 'Name', company: 'Company', location: 'Location' } },
};

export const offices = {
  title: 'Contact Information', // contact.u055
  list: footer.offices, // contact.u057–u067
  hours: footer.hours, // contact.u068–u077
  zoneName: 'Pacific Time (PT)', // u076
  zoneCity: 'Los Angeles, CA (UTC-8/UTC-7)', // u077
  state: footer.state,
};

export const contactFaq = faq.contact;
