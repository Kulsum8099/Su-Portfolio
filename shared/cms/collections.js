// Repeating content with its own admin screen, plus the Profile and Project
// forms. Pages show these through the matching sections.
import { ACCENTS, EMAIL_PATTERN, LIMITS, PHONE_PATTERN } from '../content.js';
import {
  color, file, group, icon, image, items, link, list, options, range, richtext, select, text, textarea, toggle,
} from './fields.js';
import { pastel } from './sections.js';

export const COLLECTIONS = {
  services: {
    label: 'Services',
    singular: 'service',
    titleField: 'title',
    fields: {
      title: text('Title', { required: true, max: 100 }),
      text: textarea('Short description', { max: 400, rows: 3 }),
      details: richtext('Full description', { max: 6000, hint: 'Shown on the Services page.' }),
      icon: icon('Icon', { default: 'layers' }),
      color: pastel('Colour', { default: 'pink' }),
      tags: list('Tags', { max: 40, maxItems: 8 }),
      image: image('Image', { decorative: true }),
      href: link('Goes to', { hint: 'Leave empty to open the service on the Services page.' }),
      linkLabel: text('Link text', { max: 40 }),
    },
  },
  testimonials: {
    label: 'Testimonials',
    singular: 'testimonial',
    titleField: 'name',
    fields: {
      headline: textarea('Headline quote', { max: 160, rows: 2 }),
      quote: textarea('Full quote', { required: true, max: 1500, rows: 5 }),
      name: text('Name', { required: true, max: 80 }),
      role: text('Role and company', { max: 120 }),
      photo: image('Photo', { decorative: true }),
      logo: image('Company logo'),
      company: text('Company name', { max: 60, hint: 'Shown when there is no logo.' }),
      rating: range('Stars', { min: 0, max: 5, step: 1, default: 0, hint: '0 hides the stars.' }),
      ratingLabel: text('Stars description', { max: 80, hint: 'Read out by screen readers.' }),
      href: link('Profile link'),
      hrefLabel: text('Profile link text', { max: 40 }),
      sample: toggle('This is sample content', { hint: 'The dashboard reminds you to replace samples. Turn this off for real quotes.' }),
    },
  },
  faqs: {
    label: 'FAQs',
    singular: 'question',
    titleField: 'question',
    fields: {
      question: text('Question', { required: true, max: 160 }),
      answer: richtext('Answer', { required: true, max: 3000 }),
      color: pastel('Colour', { default: 'yellow' }),
    },
  },
};
export const COLLECTION_NAMES = Object.keys(COLLECTIONS);

const period = text('Period', { max: LIMITS.period });

export const PROFILE_FIELDS = {
  name: text('Full name', { required: true, max: LIMITS.name, section: 'You' }),
  role: text('Role', { max: LIMITS.role, section: 'You' }),
  availability: text('Availability note', { max: LIMITS.note, section: 'You' }),
  availabilityOn: toggle('Show the green dot', { default: true, section: 'You' }),
  aboutQuote: text('Personal line', { max: LIMITS.quote, section: 'You', hint: 'Shown with your experience.' }),
  resume: file('Résumé (PDF)', { section: 'You', hint: 'Buttons that go to “Download résumé” use this file.' }),
  email: text('Email', { max: LIMITS.email, pattern: `${EMAIL_PATTERN.source}`, patternMessage: 'Enter a valid email address.', section: 'Contact' }),
  phone: text('Phone', { max: LIMITS.phone, pattern: `${PHONE_PATTERN.source}`, patternMessage: 'Use digits, spaces and + ( ) - only.', section: 'Contact' }),
  website: link('Website', { section: 'Contact' }),
  linkedin: link('LinkedIn profile', { section: 'Contact' }),
  socials: items('Social links', {
    of: {
      label: text('Name', { required: true, max: LIMITS.linkLabel }),
      url: link('Address', { required: true }),
      icon: icon('Icon', { default: 'globe' }),
    },
    maxItems: 12, itemName: 'link', titleField: 'label', section: 'Contact',
    hint: 'LinkedIn is added from the field above.',
  }),
  experience: items('Jobs', {
    of: {
      title: text('Job title', { required: true, max: LIMITS.entryTitle }),
      organization: text('Company', { max: LIMITS.entryMeta }),
      period,
      description: textarea('Description', { max: 800, rows: 3 }),
      logo: image('Logo', { decorative: true }),
    },
    maxItems: 30, itemName: 'job', titleField: 'title', section: 'Résumé',
  }),
  education: items('Education', {
    of: {
      degree: text('Degree or course', { required: true, max: LIMITS.entryTitle }),
      institution: text('Institution', { max: LIMITS.entryMeta }),
      location: text('Location', { max: LIMITS.entryMeta }),
      period,
    },
    maxItems: 20, itemName: 'entry', titleField: 'degree', section: 'Résumé',
  }),
  certifications: items('Certificates', {
    of: {
      title: text('Certificate', { required: true, max: LIMITS.entryTitle }),
      issuer: text('Issued by', { max: LIMITS.entryMeta }),
      url: link('Link to the certificate'),
    },
    maxItems: 30, itemName: 'certificate', titleField: 'title', section: 'Résumé',
  }),
  awards: items('Awards', {
    of: {
      title: text('Award', { required: true, max: LIMITS.entryTitle }),
      issuer: text('Given by', { max: LIMITS.entryMeta }),
      year: text('Year', { max: LIMITS.period }),
    },
    maxItems: 20, itemName: 'award', titleField: 'title', section: 'Résumé',
  }),
  skills: list('Skills', { max: LIMITS.skill, maxItems: 60, section: 'Skills and tools' }),
  tools: items('Tools', {
    of: {
      name: text('Name', { required: true, max: LIMITS.toolName }),
      icon: icon('Icon'),
      abbr: text('Short label', { max: LIMITS.toolAbbr, hint: 'Shown when there is no icon, for example Ps.' }),
      color: color('Colour', { default: '#8B5CF6' }),
      category: text('Category', { max: 40 }),
      note: text('Note', { max: 120, hint: 'Slides out when the card is pointed at or tapped.' }),
    },
    maxItems: 60, itemName: 'tool', titleField: 'name', section: 'Skills and tools',
  }),
};

export const PROJECT_ACCENTS = [...new Set([...ACCENTS, 'yellow', 'lemon'])];

export const PROJECT_FIELDS = {
  title: text('Title', { required: true, max: LIMITS.title, section: 'Basics' }),
  slug: text('Page address', { max: LIMITS.slug, section: 'Basics', hint: 'Letters, numbers and hyphens. Filled in from the title if empty.' }),
  subtitle: text('Subtitle', { max: LIMITS.subtitle, section: 'Basics' }),
  summary: textarea('Short overview', { max: LIMITS.summary, rows: 3, section: 'Basics' }),
  category: text('Category', { max: LIMITS.category, section: 'Basics', hint: 'Used by the filters.' }),
  accent: select('Colour', { options: options({ pink: 'Pink', blue: 'Blue', yellow: 'Yellow', lemon: 'Lemon', green: 'Green', purple: 'Purple' }), section: 'Basics' }),
  coverImage: image('Cover image', { section: 'Images' }),
  previews: items('Preview images', {
    of: { image: image('Image', { required: true }) },
    maxItems: 6, itemName: 'image', section: 'Images',
    hint: 'Shown when a card is pointed at, and used by the film strip.',
  }),
  role: text('Role', { max: LIMITS.meta, section: 'Details' }),
  client: text('Client', { max: LIMITS.meta, section: 'Details' }),
  timeline: text('Timeline', { max: LIMITS.meta, section: 'Details' }),
  year: text('Year', { max: 20, section: 'Details' }),
  projectType: text('Project type', { max: 80, section: 'Details' }),
  platform: text('Platform', { max: 80, section: 'Details' }),
  industry: text('Industry', { max: 80, section: 'Details' }),
  highlight: text('Highlight', { max: 160, section: 'Details', hint: 'One line worth remembering, shown on the featured project.' }),
  cardTags: list('Card tags', { max: 30, maxItems: 4, section: 'Details' }),
  technologies: list('Tools and technologies', { max: LIMITS.technology, maxItems: LIMITS.technologies, section: 'Details' }),
  links: items('Links', {
    of: { label: text('Name', { required: true, max: LIMITS.linkLabel }), url: link('Address', { required: true }) },
    maxItems: LIMITS.links, itemName: 'link', titleField: 'label', section: 'Details',
  }),
  seo: group('Search and sharing', {
    section: 'Search',
    of: {
      title: text('Title', { max: 70, hint: 'Leave empty to use the project title.' }),
      description: textarea('Description', { max: 200, rows: 2, hint: 'Leave empty to use the short overview.' }),
      image: image('Image shown when shared', { hint: 'Leave empty to use the cover image.' }),
      noIndex: toggle('Hide from search engines'),
    },
  }),
};

export const PAGE_SEO_FIELDS = {
  title: text('Title', { max: 70, hint: 'Leave empty to use the page name.' }),
  description: textarea('Description', { max: 200, rows: 2 }),
  image: image('Image shown when shared'),
  noIndex: toggle('Hide from search engines'),
};
