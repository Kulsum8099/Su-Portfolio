// Every section a page can contain. Adding a field here gives it a form
// control, validation, storage and a default in one step; the matching
// component in src/sections/ reads it.
import {
  color, group, icon, image, items, link, list, number, options, projectRef, projectRefs, range,
  richtext, select, text, textarea, toggle, videoUrl,
} from './fields.js';

export const PASTELS = {
  white: 'White',
  pink: 'Pink',
  blue: 'Blue',
  yellow: 'Yellow',
  lemon: 'Lemon',
  green: 'Green',
  purple: 'Purple',
  dark: 'Dark',
};
export const pastel = (label = 'Colour', options_ = {}) => select(label, { options: options(PASTELS), ...options_ });

const HEADING_HINT = 'Press Enter for a new line. ==word== highlights it, *word* sets it in the accent font.';

export const buttonFields = {
  label: text('Button text', { required: true, max: 60 }),
  href: link('Goes to', { required: true }),
  style: select('Style', {
    options: options({ primary: 'Solid', secondary: 'White', pinned: 'Pinned note', plain: 'Text only' }),
  }),
  icon: icon('Icon'),
};

export const chipFields = {
  text: text('Text', { required: true, max: 40 }),
  icon: icon('Icon'),
  color: pastel(),
};

const buttons = (max = 3) => items('Buttons', { of: buttonFields, maxItems: max, itemName: 'button', titleField: 'label' });

const head = {
  chip: group('Label', {
    of: {
      text: text('Text', { max: 40 }),
      icon: icon('Icon'),
      color: pastel('Colour', { default: 'blue' }),
      style: select('Style', { options: options({ sticker: 'Tilted sticker', pill: 'Small pill', plain: 'Plain text' }) }),
    },
  }),
  heading: textarea('Heading', { max: 220, rows: 2, hint: HEADING_HINT }),
  intro: textarea('Text under the heading', { max: 700, rows: 3 }),
};

const design = {
  background: select('Background', {
    tab: 'design',
    options: options({
      paper: 'Paper grid',
      plain: 'Plain',
      landscape: 'Landscape image',
      lines: 'Hairline grid',
      glow: 'Dark with a moving glow',
      dark: 'Dark',
      custom: 'Own colour',
    }),
  }),
  backgroundImage: image('Background image', { tab: 'design', when: { background: ['landscape'] }, decorative: true }),
  backgroundColor: color('Own background colour', { tab: 'design', when: { background: ['custom'] } }),
  overlay: range('Darken the background image', { tab: 'design', min: 0, max: 80, step: 5, unit: '%', default: 10, when: { background: ['landscape'] } }),
  textTone: select('Text colour', { tab: 'design', options: options({ auto: 'Automatic', dark: 'Dark', light: 'Light' }) }),
  spacing: select('Space above and below', {
    tab: 'design',
    options: options({ normal: 'Normal', compact: 'Compact', roomy: 'Roomy', none: 'None' }),
  }),
  doodles: toggle('Show doodles', { tab: 'design' }),
};

const compareFields = {
  before: image('Before image'),
  after: image('After image'),
  beforeLabel: text('Before label', { max: 40 }),
  afterLabel: text('After label', { max: 40 }),
  hint: text('Hint under the slider', { max: 120 }),
  start: range('Starting position', { min: 5, max: 95, step: 5, unit: '%', default: 50 }),
};

const defineSection = (config) => ({
  ...config,
  fields: { ...config.fields, ...(config.noDesign ? {} : design) },
});

export const SECTIONS = {
  hero: defineSection({
    label: 'Hero',
    description: 'The first screen of a page.',
    icon: 'sparkles',
    variants: {
      landscape: 'Landscape with stickers',
      portrait: 'Portrait over moving text',
      compare: 'Dark with a before/after slider',
    },
    fields: {
      heading: textarea('Headline', { max: 160, rows: 4, required: true, hint: HEADING_HINT }),
      chips: items('Stickers', { of: chipFields, maxItems: 4, itemName: 'sticker', titleField: 'text', hint: 'Phones show the first two.' }),
      showAvailability: toggle('Show the name card', { default: true, hint: 'Name, role and note come from Profile.' }),
      avatar: image('Small photo', { hint: 'Used in the name card.', decorative: true }),
      phraseLead: text('Text before the changing words', { max: 60 }),
      phrases: list('Changing words', { max: 40, maxItems: 8 }),
      tagline: textarea('Short tagline', { max: 200, rows: 3 }),
      description: textarea('Description', { max: 500, rows: 3, variants: ['portrait', 'compare'] }),
      buttons: buttons(3),
      showProjects: toggle('Show featured projects', { default: true, variants: ['landscape'] }),
      projectsLabel: text('Project card link text', { max: 40, variants: ['landscape'] }),
      portrait: image('Portrait', { variants: ['portrait'], hint: 'A cut-out PNG or WebP works best.' }),
      backgroundWords: list('Large background words', { max: 24, maxItems: 5, variants: ['portrait', 'compare'] }),
      roles: list('Role labels', { max: 40, maxItems: 5, variants: ['compare'] }),
      showTools: toggle('Show tool icons', { variants: ['portrait'], default: true, hint: 'Tools come from Profile.' }),
      showSocials: toggle('Show social links', { variants: ['portrait', 'compare'], default: true }),
      scrollLabel: text('Scroll cue', { max: 40, variants: ['portrait', 'compare'] }),
      circleText: text('Text around the round button', { max: 60, variants: ['portrait', 'compare'] }),
      circleHref: link('Round button goes to', { variants: ['portrait', 'compare'] }),
      compare: group('Before/after slider', { of: compareFields, variants: ['compare'] }),
    },
  }),

  socialProof: defineSection({
    label: 'Social proof',
    description: 'A short trust statement between two laurels.',
    icon: 'award',
    fields: {
      avatars: items('Photos', { of: { image: image('Photo', { required: true }) }, maxItems: 7, itemName: 'photo' }),
      rating: range('Stars', { min: 0, max: 5, step: 1, default: 0, hint: '0 hides the stars.' }),
      ratingLabel: text('Stars description', { max: 80, hint: 'Read out by screen readers, for example “Rated 5 out of 5”.' }),
      heading: textarea('Heading', { max: 160, rows: 2, hint: HEADING_HINT }),
      intro: textarea('Text', { max: 400, rows: 3 }),
      laurels: toggle('Show laurels', { default: true }),
    },
  }),

  roleWords: defineSection({
    label: 'Role words',
    description: 'Very large words that shrink and blur as you scroll.',
    icon: 'type',
    fields: {
      words: list('Words', { max: 28, maxItems: 8 }),
      wordColor: color('Word colour'),
    },
  }),

  about: defineSection({
    label: 'About',
    description: 'Introduction, photo and pinned number cards.',
    icon: 'user',
    variants: { cards: 'Centred with pinned cards', portrait: 'Photo beside numbers' },
    fields: {
      ...head,
      greeting: text('Greeting', { max: 60 }),
      greetingAvatar: image('Photo beside the greeting', { decorative: true }),
      body: textarea('Longer text', { max: 1500, rows: 5, hint: 'Words darken one after another while scrolling.' }),
      portrait: image('Portrait', { variants: ['portrait'] }),
      stats: items('Numbers', {
        of: {
          value: text('Number', { required: true, max: 12 }),
          label: text('Label', { required: true, max: 60 }),
          text: textarea('Description', { max: 200, rows: 2 }),
          color: pastel('Corner colour', { default: 'lemon' }),
        },
        maxItems: 6,
        itemName: 'number',
        titleField: 'label',
      }),
      buttons: buttons(2),
    },
  }),

  statement: defineSection({
    label: 'Statement',
    description: 'One big sentence that sharpens word by word while images pass over it.',
    icon: 'quote',
    fields: {
      chip: head.chip,
      statement: textarea('Statement', { required: true, max: 400, rows: 4 }),
      attribution: text('Signed by', { max: 80 }),
      images: items('Images', {
        of: {
          image: image('Image', { required: true }),
          size: select('Size', { options: options({ medium: 'Medium', small: 'Small', large: 'Large', wide: 'Full width' }) }),
          side: select('Position', { options: options({ left: 'Left', center: 'Centre', right: 'Right' }) }),
        },
        maxItems: 8,
        itemName: 'image',
      }),
    },
  }),

  services: defineSection({
    label: 'Services',
    description: 'Shows the entries from the Services screen.',
    icon: 'layers',
    source: 'services',
    variants: { rows: 'Pastel rows', tinted: 'List with a colour-changing image', checklist: 'Checklist with image rows' },
    fields: {
      ...head,
      limit: number('How many to show', { min: 0, max: 24, default: 0, hint: '0 shows all of them.' }),
      image: image('Image', { variants: ['tinted'], hint: 'Tinted with each service’s colour.', decorative: true }),
      showColorCodes: toggle('Show colour codes', { variants: ['tinted'], default: true }),
      checklistTitle: text('Checklist title', { max: 80, variants: ['checklist'] }),
      checklist: list('Checklist', { max: 100, maxItems: 10, variants: ['checklist'] }),
      buttons: buttons(2),
    },
  }),

  process: defineSection({
    label: 'Process',
    description: 'Steps joined by lines that draw themselves on scroll.',
    icon: 'route',
    fields: {
      ...head,
      steps: items('Steps', {
        of: {
          label: text('Small label', { max: 40 }),
          title: text('Title', { required: true, max: 100 }),
          text: textarea('Text', { max: 400, rows: 3 }),
          image: image('Image'),
        },
        maxItems: 10,
        itemName: 'step',
        titleField: 'title',
      }),
      connectorLabel: text('Text on the connecting lines', { max: 24 }),
    },
  }),

  marquee: defineSection({
    label: 'Moving strip',
    description: 'A line of text that scrolls sideways.',
    icon: 'arrow-right',
    fields: {
      phrases: list('Phrases', { max: 60, maxItems: 10 }),
      dotColor: pastel('Dot colour', { default: 'pink' }),
      speed: range('Seconds per loop', { min: 8, max: 80, step: 2, default: 24, unit: 's' }),
    },
  }),

  projects: defineSection({
    label: 'Projects',
    description: 'Shows the projects you have published.',
    icon: 'folder',
    source: 'projects',
    variants: {
      windows: 'Tilted browser windows',
      carousel: '3D orbit that settles into a grid',
      stack: 'Cards that slide over each other',
      grid: 'Simple grid',
    },
    fields: {
      ...head,
      source: select('Which projects', {
        options: options({ featured: 'Featured projects', all: 'All published projects', chosen: 'Projects I choose' }),
      }),
      chosen: projectRefs('Chosen projects', { hint: 'Shown in this order.', when: { source: ['chosen'] } }),
      limit: number('How many to show', { min: 0, max: 60, default: 0, hint: '0 shows all of them.' }),
      showFilters: toggle('Show category filters'),
      cardLabel: text('Card link text', { max: 40, variants: ['windows', 'stack', 'grid'] }),
      orbitWords: list('Large words behind the orbit', { max: 20, maxItems: 2, variants: ['carousel'] }),
      buttons: buttons(2),
    },
  }),

  featuredProject: defineSection({
    label: 'Featured project',
    description: 'One project shown as a strip of film frames.',
    icon: 'camera',
    source: 'projects',
    fields: {
      ...head,
      project: projectRef('Project', { hint: 'Leave empty to use the first featured project.' }),
      frames: items('Film frames', {
        of: { image: image('Image', { required: true }), marked: toggle('Circle this frame') },
        maxItems: 12,
        itemName: 'frame',
        hint: 'Leave empty to use the project’s own images.',
      }),
      prompt: text('Hint under the frames', { max: 80 }),
      roleLabel: text('Label for the role', { max: 40 }),
      highlight: text('Highlighted note', { max: 140 }),
      openLabel: text('Button text', { max: 40 }),
    },
  }),

  comparison: defineSection({
    label: 'Before/after slider',
    description: 'Drag to compare two images.',
    icon: 'chevrons-horizontal',
    fields: { ...head, ...compareFields },
  }),

  bento: defineSection({
    label: 'Reasons grid',
    description: 'Tiles of different sizes: photos, numbers, a clock, a slider.',
    icon: 'grid',
    fields: {
      ...head,
      tiles: items('Tiles', {
        of: {
          type: select('Type', {
            options: options({
              image: 'Image with text',
              photos: 'Pile of photos',
              compare: 'Before/after slider',
              counter: 'Number that counts up',
              clock: 'Clock',
              text: 'Text only',
            }),
          }),
          size: select('Size', { options: options({ small: 'Small', tall: 'Tall', wide: 'Wide' }) }),
          title: textarea('Title', { max: 120, rows: 2 }),
          text: textarea('Text', { max: 240, rows: 2 }),
          value: number('Number', { min: 0, max: 1000000, when: { type: ['counter'] } }),
          suffix: text('After the number', { max: 8, when: { type: ['counter'] } }),
          icon: icon('Icon'),
          color: pastel('Background', { default: 'white' }),
          images: items('Images', {
            of: { image: image('Image', { required: true }) },
            maxItems: 6,
            itemName: 'image',
            when: { type: ['image', 'photos', 'compare', 'counter'] },
            hint: 'The before/after tile uses the first two.',
          }),
        },
        maxItems: 12,
        itemName: 'tile',
        titleField: 'title',
      }),
    },
  }),

  tools: defineSection({
    label: 'Tools',
    description: 'Shows the tools from Profile.',
    icon: 'pen-tool',
    source: 'profile',
    variants: { mat: 'Cards on a cutting mat', strip: 'Moving logo strip', both: 'Logo strip and cutting mat' },
    fields: {
      ...head,
      updated: text('Updated note', { max: 60 }),
      otherCategory: text('Name for tools without a category', { max: 40, variants: ['mat', 'both'] }),
      matLabel: text('Small print on the mat', { max: 80, variants: ['mat', 'both'] }),
      measureLabel: text('Word before the measurement', { max: 40, variants: ['mat', 'both'] }),
      measureUnit: text('Unit after the measurement', { max: 12, variants: ['mat', 'both'] }),
      matColor: color('Mat colour', { tab: 'design', variants: ['mat', 'both'] }),
      tapeColor: color('Tape measure colour', { tab: 'design', variants: ['mat', 'both'] }),
    },
  }),

  experience: defineSection({
    label: 'Experience and education',
    description: 'Shows jobs, education, certificates and awards from Profile.',
    icon: 'briefcase',
    source: 'profile',
    variants: { credits: 'Film credits', list: 'Simple list' },
    fields: {
      ...head,
      experienceTitle: text('Title above jobs', { max: 60 }),
      educationTitle: text('Title above education', { max: 60 }),
      certificationsTitle: text('Title above certificates', { max: 60 }),
      awardsTitle: text('Title above awards', { max: 60 }),
      showExperience: toggle('Show jobs', { default: true }),
      showEducation: toggle('Show education', { default: true }),
      showCertifications: toggle('Show certificates', { default: true }),
      showAwards: toggle('Show awards', { default: true }),
      frameTopLeft: text('Frame text, top left', { max: 60, variants: ['credits'] }),
      frameTopRight: text('Frame text, top right', { max: 60, variants: ['credits'] }),
      frameBottomLeft: text('Frame text, bottom left', { max: 60, variants: ['credits'] }),
      timecodeLabel: text('Text before the timecode', { max: 20, variants: ['credits'] }),
      closingLead: text('Closing line', { max: 80, variants: ['credits'] }),
      closingName: text('Closing name', { max: 60, variants: ['credits'] }),
      closingNote: text('Under the closing name', { max: 100, variants: ['credits'] }),
      buttons: buttons(2),
    },
  }),

  skills: defineSection({
    label: 'Skills',
    description: 'Shows the skills from Profile.',
    icon: 'puzzle',
    source: 'profile',
    fields: { ...head },
  }),

  testimonials: defineSection({
    label: 'Testimonials',
    description: 'Shows the entries from the Testimonials screen.',
    icon: 'message',
    source: 'testimonials',
    variants: { pinned: 'Pinned cards', columns: 'Cards passing over the heading' },
    fields: { ...head, limit: number('How many to show', { min: 0, max: 24, default: 0, hint: '0 shows all of them.' }) },
  }),

  faqs: defineSection({
    label: 'Questions',
    description: 'Shows the entries from the FAQs screen.',
    icon: 'help',
    source: 'faqs',
    variants: { scattered: 'Scattered notes', list: 'List' },
    fields: { ...head, openFirst: toggle('Open the first question') },
  }),

  cta: defineSection({
    label: 'Call to action',
    description: 'A coloured panel whose grid bends near the pointer.',
    icon: 'zap',
    fields: {
      heading: textarea('Heading', { required: true, max: 160, rows: 2, hint: HEADING_HINT }),
      intro: textarea('Text', { max: 400, rows: 3 }),
      buttons: buttons(2),
      panelColor: color('Panel colour'),
      gridEffect: toggle('Grid reacts to the pointer', { default: true }),
    },
  }),

  contact: defineSection({
    label: 'Contact form',
    description: 'The contact form as part of a page. Its wording is in Contact form settings.',
    icon: 'mail',
    source: 'contact',
    fields: { ...head },
  }),

  richText: defineSection({
    label: 'Text',
    description: 'Free text with headings, lists and links.',
    icon: 'align-left',
    fields: {
      ...head,
      body: richtext('Text', { max: 12000 }),
      align: select('Alignment', { options: options({ left: 'Left', center: 'Centre' }) }),
      buttons: buttons(3),
    },
  }),

  mediaText: defineSection({
    label: 'Image and text',
    description: 'An image next to text.',
    icon: 'image',
    fields: {
      ...head,
      image: image('Image', { required: true }),
      body: richtext('Text', { max: 6000 }),
      side: select('Image on the', { options: options({ left: 'Left', right: 'Right' }) }),
      buttons: buttons(2),
    },
  }),

  gallery: defineSection({
    label: 'Gallery',
    description: 'A set of images visitors can enlarge.',
    icon: 'image',
    variants: { grid: 'Grid', carousel: 'Sideways row', film: 'Film frames' },
    fields: {
      ...head,
      images: items('Images', {
        of: { image: image('Image', { required: true }), caption: text('Caption', { max: 200 }) },
        maxItems: 30,
        itemName: 'image',
      }),
    },
  }),

  video: defineSection({
    label: 'Video',
    description: 'A YouTube, Vimeo or .mp4 video that loads when played.',
    icon: 'video',
    fields: {
      ...head,
      url: videoUrl('Video link', { required: true }),
      title: text('Video title', { max: 120, hint: 'Read out by screen readers.' }),
      poster: image('Cover image', { decorative: true }),
      caption: text('Caption', { max: 200 }),
    },
  }),
};

export const SECTION_TYPES = Object.keys(SECTIONS);
export { compareFields, HEADING_HINT };
