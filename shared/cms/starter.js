// Starting content for a new database. `npm run cms:migrate` writes it into
// MongoDB once; from then on the admin panel owns every word. The site also
// shows it while no database is connected (for example on a fresh preview).
// Nothing here ever replaces a field someone has emptied or edited.
import { normalizeSections } from './entries.js';
import { CONTACT_LINK, normalizeValues } from './fields.js';
import { COLLECTIONS, PAGE_SEO_FIELDS } from './collections.js';
import { SETTINGS } from './settings.js';

const art = (name, width, height, alt = '') => ({ url: `/images/art/${name}.webp`, alt, width, height });
const about = (name, width, height, alt = '') => ({ url: `/images/about/${name}.webp`, alt, width, height });

export const IMAGES = {
  hills: art('hills', 1920, 1200),
  meadow: art('meadow', 1920, 1100),
  wireframe: art('wireframe', 1024, 1024, 'Wireframe of the Medi-Connect dashboard'),
  dashboard: art('dashboard-detail', 740, 500, 'Close-up of dashboard cards with patient numbers and charts'),
  app: art('app-detail', 880, 880, 'Close-up of a finance app with a budget bar and spending categories'),
  travel: art('travel-detail', 830, 440, 'Close-up of a travel website with a mountain banner and search bar'),
  final: { url: '/images/projects/mediconnect.webp', width: 1024, height: 1024, alt: 'Finished Medi-Connect dashboard' },
  finwise: { url: '/images/projects/finwise.webp', width: 1024, height: 1024, alt: 'Finwise budget app on a phone' },
  trip: { url: '/images/projects/mytripmates.webp', width: 1024, height: 1024, alt: 'My Trip Mates website home page' },
  portrait: about('portrait', 896, 1194, 'Illustration of Kulsum sketching app screens at a drawing desk, with a kitten on a pile of books'),
  avatar: about('avatar', 400, 400, 'Illustrated portrait of Kulsum'),
  sketching: about('sketching', 860, 660, 'Hands drawing wireframes on a tablet beside paper sketches'),
  screen: about('screen', 800, 600, 'Four app screens on a desktop monitor'),
  desk: about('at-the-desk', 800, 800, 'Illustration of Kulsum working at a desk'),
  cat: about('studio-cat', 660, 660, 'Kitten sitting on a pile of design books'),
};
const { hills, meadow } = IMAGES;

const SETTINGS_SEED = {
  brand: { siteName: 'Umme Kulsum Suriya', logoText: 'Kulsum®', language: 'en' },
  theme: {},
  navigation: {
    position: 'bottom',
    links: [
      { label: 'Home', href: '/#home', icon: 'home', color: 'blue' },
      { label: 'About', href: '/#about', icon: 'user', color: 'purple' },
      { label: 'Services', href: '/#services', icon: 'layers', color: 'yellow' },
      { label: 'Work', href: '/#projects', icon: 'folder', color: 'pink' },
      { label: 'Reviews', href: '/#reviews', icon: 'message', color: 'lemon' },
      { label: 'FAQs', href: '/#faqs', icon: 'help', color: 'green' },
      { label: 'Contact', href: CONTACT_LINK, icon: 'mail', color: 'blue' },
    ],
    buttonLabel: 'Let’s talk',
    buttonHref: CONTACT_LINK,
  },
  footer: {
    heading: 'Let’s make\nsomething\npeople love',
    chips: [
      { text: 'UX research', icon: 'search', color: 'pink' },
      { text: 'Interfaces', icon: 'pen-tool', color: 'lemon' },
      { text: 'Prototypes', icon: 'pointer', color: 'purple' },
    ],
    kicker: 'Have an idea?\nTell me about it and we’ll work out the next step together.',
    button: [{ label: 'Let’s chat', href: CONTACT_LINK, style: 'secondary' }],
    image: meadow,
    pattern: 'let’s work together',
    links: [
      { label: 'About', href: '/#about' },
      { label: 'Services', href: '/services' },
      { label: 'Projects', href: '/projects' },
      { label: 'Reviews', href: '/#reviews' },
      { label: 'FAQs', href: '/#faqs' },
    ],
    copyright: '© {year} Umme Kulsum Suriya',
  },
  contact: {
    windowTitle: 'New message',
    title: 'Tell me about your project',
    intro: 'A few lines are enough. I usually reply within 24 hours.',
    emailTitle: 'Email',
    phoneTitle: 'Phone',
    copyLabel: 'Copy',
    copiedLabel: 'Copied',
    nameLabel: 'Your name',
    namePlaceholder: 'How should I call you?',
    emailLabel: 'Your email',
    emailPlaceholder: 'name@example.com',
    messageLabel: 'Message',
    messagePlaceholder: 'What are you working on, and what do you need help with?',
    submitLabel: 'Send message',
    sendingLabel: 'Sending…',
    successTitle: 'Message sent',
    successText: 'Thank you. I’ll reply to the email address you gave me.',
    nameError: 'Enter your name.',
    emailError: 'Enter an email address I can reply to.',
    messageError: 'Write at least 10 characters so I know how to help.',
    sendError: 'Your message wasn’t sent. Check your connection and try again, or email me directly.',
  },
  extras: {
    loaderText: 'Kulsum®',
    loaderNote: 'UX/UI design portfolio',
    cursor: 'eyes',
    cursorLabel: 'you',
    dragLabel: 'drag',
    quickIcon: 'whatsapp',
    quickLabel: 'Chat on WhatsApp',
    quickHref: 'https://wa.me/8801904711808',
  },
  seo: {
    title: 'Umme Kulsum Suriya | UX/UI designer',
    titleTemplate: '{page} | {site}',
    description: 'Portfolio of Umme Kulsum Suriya, a UX/UI designer working on web apps, mobile apps and websites. Case studies from research to final interface.',
    shareImage: hills,
    keywords: ['UX designer', 'UI designer', 'product design', 'portfolio'],
  },
  text: {
    skipLink: 'Skip to content',
    navName: 'Main navigation',
    homeLink: 'Go to the home page',
    close: 'Close',
    previous: 'Previous',
    next: 'Next',
    enlarge: 'Enlarge image',
    viewer: 'Image viewer',
    sliderName: 'Move the divider to compare the two images',
    newTab: '(opens in a new tab)',
    loading: 'Loading',
    imageCount: '{current} of {total}',
    pause: 'Pause moving text',
    resume: 'Play moving text',
    allFilter: 'All',
    filterName: 'Filter projects by category',
    noProjects: 'No projects here yet. New work is on its way.',
    onThisPage: 'On this page',
    nextProject: 'Next project',
    allProjects: 'All projects',
    clientLabel: 'Client',
    roleLabel: 'Role',
    timelineLabel: 'Timeline',
    yearLabel: 'Year',
    typeLabel: 'Type',
    platformLabel: 'Platform',
    industryLabel: 'Industry',
    toolsLabel: 'Tools',
    previewNote: 'Preview: visitors can’t see this version yet.',
    playVideo: 'Play video',
    openPrototype: 'Open prototype',
    missingTitle: 'This page wandered off',
    missingText: 'The address may have changed. Try the home page or the projects instead.',
    missingCode: '404',
    missingProjectTitle: 'Project not found',
    missingProjectText: 'This case study may have been renamed or taken down. The other projects are still here.',
    homeButton: 'Go home',
    projectsButton: 'See projects',
    errorTitle: 'This page didn’t load',
    errorText: 'Check your connection and try again.',
    retry: 'Try again',
    signInTitle: 'Sign in to preview',
    signInText: 'Unpublished versions are only visible to admins.',
    signInButton: 'Sign in',
  },
};

const chip = (text, icon, color = 'blue', style = 'sticker') => ({ text, icon, color, style });

const HOME_SECTIONS = [
  {
    type: 'hero', variant: 'landscape', anchor: 'home',
    data: {
      heading: 'I design\nproducts\npeople\nenjoy using',
      chips: [
        { text: 'UX research', icon: 'search', color: 'lemon' },
        { text: 'Interfaces', icon: 'pen-tool', color: 'pink' },
        { text: 'Prototypes', icon: 'pointer', color: 'purple' },
      ],
      avatar: IMAGES.avatar,
      phraseLead: 'Mostly',
      phrases: ['web apps', 'mobile apps', 'websites', 'design systems'],
      tagline: 'Less guessing.\nMore listening, sketching\nand testing.',
      projectsLabel: 'View case study',
      // Ready for the other two layouts, should they be chosen.
      description: 'I turn research into clear, friendly interfaces for web and mobile products.',
      buttons: [],
      portrait: IMAGES.portrait,
      backgroundWords: ['UX designer', 'UI designer'],
      roles: ['UX/UI designer', 'Brand designer'],
      scrollLabel: 'Scroll down',
      circleText: 'let’s work together • say hello •',
      circleHref: CONTACT_LINK,
      compare: { before: IMAGES.wireframe, after: IMAGES.final, beforeLabel: 'Wireframe', afterLabel: 'Final design', hint: 'Drag to compare the wireframe with the final design' },
      background: 'landscape', backgroundImage: hills, spacing: 'none', textTone: 'light', overlay: 15,
    },
  },
  {
    type: 'socialProof', anchor: '',
    data: {
      avatars: [{ image: IMAGES.finwise }, { image: IMAGES.avatar }, { image: IMAGES.trip }],
      heading: 'Working with startups and businesses since 2018',
      intro: 'More than 50 freelance projects, plus product and brand design inside agencies and product teams.',
      background: 'paper', spacing: 'compact',
    },
  },
  {
    type: 'roleWords', anchor: '',
    data: { words: ['UX designer', 'UI designer', 'Brand designer', 'Problem solver'], wordColor: '#E0FD72', background: 'dark', spacing: 'normal' },
  },
  {
    type: 'about', variant: 'cards', anchor: 'about',
    data: {
      chip: chip('About', 'user'),
      heading: 'I make complex\nthings feel simple',
      intro: 'I’m a UX/UI designer who turns research into clear, friendly interfaces that people understand the first time.',
      greeting: 'Hello, I’m Kulsum',
      greetingAvatar: IMAGES.avatar,
      body: 'I started in branding and advertising, moved into product design, and led design at a studio along the way. That mix still shapes how I work: I care about how a product looks, but I care more about whether it helps the person using it.',
      portrait: IMAGES.portrait,
      stats: [
        { value: '2018', label: 'Designing since', text: 'From branding and advertising to digital products.', color: 'lemon' },
        { value: '50+', label: 'Freelance projects', text: 'For startups and businesses around the world.', color: 'pink' },
        { value: '3', label: 'Case studies here', text: 'Healthcare, finance and travel.', color: 'blue' },
        { value: '24h', label: 'Usual reply time', text: 'Send a message and I’ll get back to you.', color: 'purple' },
      ],
      buttons: [{ label: 'Start a project', href: CONTACT_LINK, style: 'pinned' }],
      background: 'paper', doodles: true,
    },
  },
  {
    type: 'statement', anchor: '',
    data: {
      chip: chip('How I think', 'lightbulb', 'yellow', 'pill'),
      statement: 'Good design is quiet. It listens first, removes what gets in the way, and leaves people feeling a little more capable than before.',
      attribution: 'Umme Kulsum Suriya',
      images: [
        { image: IMAGES.sketching, size: 'medium', side: 'left' },
        { image: IMAGES.app, size: 'small', side: 'right' },
        { image: IMAGES.desk, size: 'large', side: 'center' },
        { image: IMAGES.dashboard, size: 'small', side: 'left' },
        { image: IMAGES.screen, size: 'medium', side: 'right' },
        { image: IMAGES.travel, size: 'wide', side: 'center' },
      ],
      background: 'plain',
    },
  },
  {
    type: 'services', variant: 'rows', anchor: 'services',
    data: {
      chip: chip('Services', 'layers'),
      heading: 'Where I\ncan help you',
      intro: '',
      image: IMAGES.sketching,
      checklistTitle: 'Every project includes',
      checklist: ['Research before screens', 'Clickable prototypes', 'Organised files your developers can use'],
      buttons: [{ label: 'See all services', href: '/services', style: 'secondary', icon: 'arrow-up-right' }],
      background: 'paper', doodles: true,
    },
  },
  {
    type: 'process', anchor: 'process',
    data: {
      chip: chip('Process', 'route', 'green', 'pill'),
      heading: 'How a project\ncomes together',
      intro: 'A clear path from the first conversation to a design your team can build.',
      steps: [
        { label: '1 / Research', title: 'Understand the problem first', text: 'I talk to users, look at what already exists and agree with you on what success means.', image: IMAGES.desk },
        { label: '2 / Design', title: 'Sketch, then sharpen', text: 'Ideas become flows, flows become wireframes, and wireframes become screens.', image: IMAGES.sketching },
        { label: '3 / Test', title: 'Try it with real people', text: 'Prototypes show what works and what doesn’t while changes are still cheap.', image: IMAGES.app },
        { label: '4 / Handoff', title: 'Ready for your developers', text: 'Specs, components and assets, organised so the build can start straight away.', image: IMAGES.screen },
      ],
      connectorLabel: 'On click',
      background: 'lines',
    },
  },
  {
    type: 'marquee', anchor: '',
    data: { phrases: ['Selected work', 'Case studies'], dotColor: 'pink', speed: 24, background: 'plain', spacing: 'compact' },
  },
  {
    type: 'projects', variant: 'windows', anchor: 'projects',
    data: {
      chip: chip('Projects', 'folder'),
      heading: 'Projects with\na story to tell',
      source: 'featured',
      cardLabel: 'View case study',
      orbitWords: ['Design', 'Stories'],
      buttons: [{ label: 'See all projects', href: '/projects', style: 'secondary', icon: 'arrow-up-right' }],
      background: 'landscape', backgroundImage: hills, textTone: 'dark', overlay: 0,
    },
  },
  {
    type: 'featuredProject', anchor: '',
    data: {
      heading: 'One project,\nframe by frame',
      frames: [
        { image: IMAGES.final, marked: true },
        { image: IMAGES.dashboard },
        { image: IMAGES.wireframe },
      ],
      prompt: 'Click a frame to enlarge it',
      roleLabel: 'Role',
      highlight: '',
      openLabel: 'Open case study',
      background: 'dark',
    },
  },
  {
    type: 'comparison', anchor: '',
    data: {
      chip: chip('From sketch to screen', 'chevrons-horizontal', 'purple', 'pill'),
      heading: 'Wireframe first,\npixels second',
      before: IMAGES.wireframe,
      after: IMAGES.final,
      beforeLabel: 'Wireframe',
      afterLabel: 'Final design',
      hint: 'Drag the divider to compare',
      background: 'plain',
    },
  },
  {
    type: 'bento', anchor: 'why',
    data: {
      chip: chip('Good to know', 'smile', 'green', 'pill'),
      heading: 'Why work\nwith me?',
      intro: 'Design is easier when it feels like a conversation. This is what you can expect.',
      tiles: [
        { type: 'photos', size: 'tall', title: 'Projects in health, finance and travel', color: 'blue', images: [{ image: IMAGES.final }, { image: IMAGES.finwise }, { image: IMAGES.trip }] },
        { type: 'image', size: 'tall', title: 'Sketches before software', color: 'yellow', images: [{ image: IMAGES.sketching }] },
        { type: 'compare', size: 'tall', title: 'From wireframe to final', color: 'dark', images: [{ image: IMAGES.wireframe }, { image: IMAGES.final }] },
        { type: 'image', size: 'small', title: 'A calm way of working', color: 'pink', images: [{ image: IMAGES.cat }] },
        { type: 'image', size: 'wide', title: 'Designed around your users', color: 'white', images: [{ image: IMAGES.travel }] },
        { type: 'counter', size: 'wide', title: 'freelance projects', value: 50, suffix: '+', color: 'lemon', images: [{ image: IMAGES.avatar }, { image: IMAGES.finwise }, { image: IMAGES.trip }] },
        { type: 'clock', size: 'small', title: 'Replies within 24 hours', icon: 'clock', color: 'purple' },
      ],
      background: 'paper',
    },
  },
  {
    type: 'tools', variant: 'both', anchor: 'tools',
    data: {
      chip: chip('Tools', 'pen-tool', 'yellow'),
      heading: 'Everything\non the ==desk==',
      intro: 'The tools I use every week, from first sketch to final file.',
      updated: '',
      otherCategory: 'Also used',
      matLabel: 'Self-healing mat, 1 square = 1 cm',
      measureLabel: 'Measured',
      measureUnit: 'cm',
      matColor: '#1F4D3F',
      tapeColor: '#F0533A',
      background: 'plain',
    },
  },
  {
    type: 'experience', variant: 'credits', anchor: 'experience',
    data: {
      chip: chip('Experience', 'briefcase', 'yellow'),
      heading: 'The credits\nso far',
      experienceTitle: 'Experience',
      educationTitle: 'Education',
      certificationsTitle: 'Certificates',
      awardsTitle: 'Awards',
      frameTopLeft: 'Career timeline',
      frameTopRight: 'UX/UI and brand design',
      frameBottomLeft: 'Experience',
      timecodeLabel: 'TC',
      closingLead: 'Designed with care by',
      closingName: 'Umme Kulsum Suriya',
      closingNote: 'UX/UI designer',
      background: 'dark',
    },
  },
  { type: 'skills', anchor: '', data: { heading: 'What I’m good at', background: 'plain', spacing: 'compact' } },
  {
    type: 'testimonials', variant: 'pinned', anchor: 'reviews',
    data: { chip: chip('Reviews', 'message'), heading: 'What people\nsay', background: 'paper', doodles: true },
  },
  {
    type: 'faqs', variant: 'scattered', anchor: 'faqs',
    data: { chip: chip('FAQs', 'help'), heading: 'Answers before\nwe start', background: 'paper', doodles: true },
  },
  {
    type: 'cta', anchor: '',
    data: {
      heading: 'Have a project in mind?\nLet’s talk it through.',
      intro: 'Share a few details and I’ll reply with questions, ideas and a suggested next step.',
      buttons: [{ label: 'Start a conversation', href: CONTACT_LINK, style: 'secondary', icon: 'arrow-up-right' }],
      panelColor: '#1D4FD8',
      gridEffect: true,
      background: 'paper', spacing: 'compact',
    },
  },
];

const PROJECTS_SECTIONS = [
  {
    type: 'projects', variant: 'stack', anchor: 'projects',
    data: {
      chip: chip('Projects', 'folder', 'pink'),
      heading: 'All projects',
      intro: 'Case studies covering the research, the interface and what changed because of the work.',
      source: 'all',
      showFilters: true,
      cardLabel: 'View case study',
      background: 'paper', spacing: 'normal',
    },
  },
  HOME_SECTIONS.find((section) => section.type === 'cta'),
];

const SERVICES_SECTIONS = [
  {
    type: 'services', variant: 'tinted', anchor: 'services',
    data: {
      chip: chip('Services', 'layers', 'yellow'),
      heading: 'What I can ==do== for you',
      intro: 'Pick one or combine them. We agree on the scope before any design work starts.',
      image: IMAGES.sketching,
      showColorCodes: true,
      background: 'paper',
    },
  },
  {
    type: 'services', variant: 'checklist', anchor: 'included',
    data: {
      heading: 'How can I help?',
      intro: 'Whatever we choose, you always get the same care.',
      limit: 3,
      checklistTitle: 'Every project includes',
      checklist: ['Research before screens', 'Clickable prototypes', 'Organised files your developers can use'],
      buttons: [{ label: 'See my work', href: '/projects', style: 'primary' }],
      background: 'plain',
    },
  },
  HOME_SECTIONS.find((section) => section.type === 'faqs'),
  HOME_SECTIONS.find((section) => section.type === 'cta'),
];

const PAGES_SEED = [
  { slug: 'home', title: 'Home', system: true, sections: HOME_SECTIONS, seo: {} },
  {
    slug: 'projects', title: 'Projects', system: true, sections: PROJECTS_SECTIONS,
    seo: { description: 'UX/UI case studies by Umme Kulsum Suriya: web apps, mobile apps and websites.' },
  },
  {
    slug: 'services', title: 'Services', system: true, sections: SERVICES_SECTIONS,
    seo: { description: 'UX research, interface design, prototyping, websites and brand identity by Umme Kulsum Suriya.' },
  },
];

const COLLECTION_SEED = {
  services: [
    { title: 'Product and app design', text: 'Mobile and web apps designed around real tasks, not feature lists.', icon: 'smartphone', color: 'pink', tags: ['User flows', 'Wireframes', 'UI design', 'Prototypes'], image: IMAGES.app, details: 'For new products and for apps that have grown hard to use.\n\n- User flows and wireframes\n- Interface design for every screen and state\n- A clickable prototype\n- Files ready for development' },
    { title: 'Website design', text: 'Clear, good-looking websites that explain what you do and guide people to the next step.', icon: 'monitor', color: 'blue', tags: ['Landing pages', 'Responsive', 'Content structure'], image: IMAGES.travel, details: 'For businesses that need a website people understand quickly.\n\n- Content structure\n- Desktop, tablet and phone designs\n- Reusable sections you can combine later' },
    { title: 'UX research', text: 'Interviews, reviews and tests that show what your users need and where they get stuck.', icon: 'search', color: 'yellow', tags: ['Interviews', 'Competitor review', 'Usability tests'], image: IMAGES.desk, details: 'For teams that want to decide with evidence.\n\n- Interviews and surveys\n- Competitor review\n- Usability tests with a short, practical report' },
    { title: 'Design systems', text: 'Shared components and rules that keep every screen consistent as your product grows.', icon: 'component', color: 'green', tags: ['Components', 'Tokens', 'Guidelines'], image: IMAGES.dashboard, details: 'For products with more than a few screens.\n\n- Colour, type and spacing rules\n- Components with every state\n- Guidelines your team can follow' },
    { title: 'Brand identity', text: 'Logos, colours and typography that make a new business easy to recognise.', icon: 'palette', color: 'purple', tags: ['Logo', 'Colour', 'Typography'], image: IMAGES.sketching, details: 'For new businesses and overdue refreshes.\n\n- Logo and variations\n- Colour and typography\n- A short guide for everyday use' },
  ],
  testimonials: [
    { headline: 'Sample: your client’s best line goes here', quote: 'This is sample text. Replace it with a real quote from someone you worked with, or hide this section until you have one.', name: 'Client name', role: 'Role, company', sample: true },
    { headline: 'Sample: one sentence that sums it up', quote: 'This is sample text. Short, specific quotes work best: what was the problem, and what changed after the project?', name: 'Client name', role: 'Role, company', sample: true },
    { headline: 'Sample: a detail only they would mention', quote: 'This is sample text. Add a photo, a company logo and a link to their profile to show the quote is genuine.', name: 'Client name', role: 'Role, company', sample: true },
  ],
  faqs: [
    { question: 'What can you design?', answer: 'Web apps, mobile apps, websites, design systems and brand identity. The *Services* section lists what each one includes.', color: 'pink' },
    { question: 'How do we start?', answer: 'Send me a short message about your project. I’ll reply with a few questions, then we agree on the scope and the first step.', color: 'lemon' },
    { question: 'What do you need from me?', answer: 'Your goals, anything you already know about your users, and one person who can answer questions along the way.', color: 'yellow' },
    { question: 'Do you do research too?', answer: 'Yes. Depending on the project that can mean interviews, a competitor review or usability tests with a prototype.', color: 'blue' },
    { question: 'Can my developers use your files?', answer: 'Yes. You get organised files with components, spacing and states, and I’m happy to answer questions during the build.', color: 'green' },
  ],
};

const stableIds = (sections, slug) => normalizeSections(sections.map((section, index) => ({ ...section, id: `${slug}-${index + 1}` })));

export const starterSettings = () =>
  Object.fromEntries(Object.entries(SETTINGS).map(([name, { fields }]) => [name, normalizeValues(fields, SETTINGS_SEED[name])]));

export const starterPages = () =>
  PAGES_SEED.map((page) => ({ ...page, sections: stableIds(page.sections, page.slug), seo: normalizeValues(PAGE_SEO_FIELDS, page.seo) }));

export const starterCollections = () =>
  Object.fromEntries(
    Object.entries(COLLECTION_SEED).map(([name, rows]) => [
      name,
      rows.map((row, index) => ({
        id: `${name}-${index + 1}`,
        visible: true,
        order: index,
        data: normalizeValues(COLLECTIONS[name].fields, row),
      })),
    ]),
  );
