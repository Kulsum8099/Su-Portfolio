// Site-wide settings, one entry per admin screen.
import {
  color, icon, image, items, link, list, options, range, select, text, textarea, toggle,
} from './fields.js';
import { buttonFields, chipFields, HEADING_HINT, pastel } from './sections.js';

export const FONTS = {
  'mona-sans': { label: 'Mona Sans', stack: '"Mona Sans", "Mona Sans fallback", system-ui, sans-serif' },
  'bricolage-grotesque': { label: 'Bricolage Grotesque', stack: '"Bricolage Grotesque", system-ui, sans-serif' },
  'space-grotesk': { label: 'Space Grotesk', stack: '"Space Grotesk", system-ui, sans-serif' },
  inter: { label: 'Inter', stack: 'Inter, system-ui, sans-serif' },
  'instrument-serif': { label: 'Instrument Serif (italic)', stack: '"Instrument Serif", Georgia, serif' },
  system: { label: 'Visitor’s own system font', stack: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
};
const fontOptions = Object.entries(FONTS).map(([value, { label }]) => ({ value, label }));

export const POSITIONS = { top: 'Top', bottom: 'Bottom', left: 'Left', right: 'Right' };

const brand = {
  label: 'Brand',
  fields: {
    siteName: text('Website name', { required: true, max: 80 }),
    logoText: text('Logo text', { max: 30, hint: 'Shown when there is no logo image.' }),
    logoImage: image('Logo image'),
    favicon: image('Browser tab icon', { hint: 'A square PNG or WebP, at least 64 × 64 pixels.', decorative: true }),
    language: text('Language code', { max: 12, default: 'en', pattern: '^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$', patternMessage: 'Use a code such as en or bn.' }),
  },
};

const theme = {
  label: 'Appearance',
  fields: {
    headingFont: select('Heading font', { options: fontOptions, section: 'Typography' }),
    bodyFont: select('Text font', { options: fontOptions, section: 'Typography' }),
    accentFont: select('Accent font', { options: fontOptions, default: 'instrument-serif', section: 'Typography', hint: 'Used for *words* and changing phrases.' }),
    headingCase: select('Heading letters', { options: options({ uppercase: 'ALL CAPITALS', none: 'As typed' }), section: 'Typography' }),
    headingWeight: range('Heading weight', { min: 400, max: 900, step: 50, default: 800, section: 'Typography' }),
    headingSize: range('Heading size', { min: 70, max: 130, step: 5, default: 100, unit: '%', section: 'Typography' }),
    textSize: range('Text size', { min: 90, max: 125, step: 5, default: 100, unit: '%', section: 'Typography' }),
    page: color('Page background', { default: '#F5F3EA', section: 'Colours' }),
    surface: color('Cards', { default: '#FFFFFF', section: 'Colours' }),
    ink: color('Text', { default: '#252525', section: 'Colours' }),
    inkSoft: color('Softer text', { default: '#525252', section: 'Colours' }),
    gridLine: color('Grid lines', { default: '#D9E1E4', section: 'Colours' }),
    accent: color('Accent', { default: '#2563EB', section: 'Colours', hint: 'Links, focus rings and details.' }),
    highlight: color('Highlight behind ==words==', { default: '#E0FD72', section: 'Colours' }),
    dark: color('Dark sections', { default: '#15171C', section: 'Colours' }),
    pink: color('Pink', { default: '#FEDCDD', section: 'Card colours' }),
    blue: color('Blue', { default: '#BBDAFE', section: 'Card colours' }),
    yellow: color('Yellow', { default: '#F3EA9A', section: 'Card colours' }),
    lemon: color('Lemon', { default: '#E0FD72', section: 'Card colours' }),
    green: color('Green', { default: '#C7F8D9', section: 'Card colours' }),
    purple: color('Purple', { default: '#E2DCFD', section: 'Card colours' }),
    radius: range('Rounded corners', { min: 0, max: 200, step: 10, default: 100, unit: '%', section: 'Shape and motion' }),
    tilt: range('Card tilt', { min: 0, max: 150, step: 10, default: 100, unit: '%', section: 'Shape and motion' }),
    shadow: select('Card shadow', { options: options({ paper: 'Paper (hard edge)', soft: 'Soft', none: 'None' }), section: 'Shape and motion' }),
    motion: select('Animation', { options: options({ full: 'Full', calm: 'Calm', off: 'Off' }), section: 'Shape and motion', hint: 'Visitors who ask their device for less motion always get less.' }),
  },
};

const navigation = {
  label: 'Navigation',
  fields: {
    enabled: toggle('Show the navigation', { default: true, section: 'Position' }),
    position: select('Position on computers', { options: options(POSITIONS), default: 'bottom', section: 'Position' }),
    mobilePosition: select('Position on phones and small tablets', { options: options({ bottom: 'Bottom', top: 'Top' }), section: 'Position' }),
    behaviour: select('While scrolling', { options: options({ always: 'Always visible', hide: 'Hide when scrolling down' }), section: 'Position' }),
    edge: range('Distance from the edge', { min: 0, max: 48, step: 2, default: 20, unit: 'px', section: 'Position' }),
    style: select('Style', { options: options({ glass: 'Light glass', smoke: 'Dark glass', dock: 'App dock', solid: 'Solid' }), section: 'Glass' }),
    opacity: range('Background strength', { min: 10, max: 100, step: 5, default: 45, unit: '%', section: 'Glass' }),
    blur: range('Blur', { min: 0, max: 40, step: 2, default: 18, unit: 'px', section: 'Glass' }),
    border: toggle('Show a border', { default: true, section: 'Glass' }),
    borderColor: color('Border colour', { default: '#FFFFFF', section: 'Glass' }),
    borderOpacity: range('Border strength', { min: 0, max: 100, step: 5, default: 70, unit: '%', section: 'Glass' }),
    shadow: select('Shadow', { options: options({ none: 'None', soft: 'Soft', medium: 'Medium', strong: 'Strong' }), default: 'medium', section: 'Glass' }),
    activeColor: color('Active item colour', { default: '#252525', section: 'Glass' }),
    showIcons: toggle('Show icons', { default: true, section: 'Items' }),
    labels: select('Names', { options: options({ hover: 'On hover or focus', always: 'Always', active: 'Only the active item', never: 'Never' }), section: 'Items', hint: 'If icons are off, names are always shown.' }),
    iconSize: range('Icon size', { min: 16, max: 32, step: 1, default: 20, unit: 'px', section: 'Items' }),
    gap: range('Space between items', { min: 0, max: 24, step: 1, default: 6, unit: 'px', section: 'Items' }),
    padding: range('Space inside', { min: 4, max: 24, step: 1, default: 8, unit: 'px', section: 'Items' }),
    radius: range('Rounded corners', { min: 0, max: 40, step: 2, default: 24, unit: 'px', section: 'Items' }),
    showLogo: toggle('Show the logo', { section: 'Items' }),
    links: items('Links', {
      of: {
        label: text('Name', { required: true, max: 30 }),
        href: link('Goes to', { required: true }),
        icon: icon('Icon', { default: 'home' }),
        color: pastel('Dock colour', { default: 'blue' }),
      },
      maxItems: 10,
      itemName: 'link',
      titleField: 'label',
      section: 'Links',
    }),
    showButton: toggle('Show an extra button', { section: 'Links' }),
    buttonLabel: text('Button text', { max: 30, section: 'Links' }),
    buttonHref: link('Button goes to', { section: 'Links' }),
  },
};

const footer = {
  label: 'Footer',
  fields: {
    enabled: toggle('Show the footer', { default: true }),
    heading: textarea('Heading', { max: 160, rows: 3, hint: HEADING_HINT }),
    chips: items('Stickers', { of: chipFields, maxItems: 4, itemName: 'sticker', titleField: 'text' }),
    kicker: textarea('Text in the corner', { max: 240, rows: 3 }),
    button: items('Buttons', { of: buttonFields, maxItems: 2, itemName: 'button', titleField: 'label' }),
    image: image('Background image', { decorative: true }),
    overlay: range('Darken the background image', { min: 0, max: 80, step: 5, unit: '%', default: 10 }),
    frameColor: pastel('Frame colour', { default: 'yellow' }),
    pattern: text('Repeating text in the frame', { max: 60 }),
    showSocials: toggle('Show social links', { default: true, hint: 'Links come from Profile.' }),
    showContact: toggle('Show email and phone', { default: true, hint: 'Details come from Profile.' }),
    links: items('Links', {
      of: { label: text('Name', { required: true, max: 40 }), href: link('Goes to', { required: true }) },
      maxItems: 14,
      itemName: 'link',
      titleField: 'label',
    }),
    copyright: text('Copyright line', { max: 160, hint: '{year} is replaced with the current year.' }),
    note: text('Extra line', { max: 200 }),
  },
};

const contact = {
  label: 'Contact form',
  fields: {
    enabled: toggle('Accept messages', { default: true, hint: 'When off, the popup shows your contact details only.' }),
    windowTitle: text('Window title', { max: 40 }),
    title: text('Title', { max: 80 }),
    intro: textarea('Text under the title', { max: 300, rows: 2 }),
    showEmail: toggle('Show your email', { default: true }),
    showPhone: toggle('Show your phone number', { default: true }),
    emailTitle: text('Label for your email', { max: 40 }),
    phoneTitle: text('Label for your phone number', { max: 40 }),
    copyLabel: text('Copy button', { max: 40 }),
    copiedLabel: text('After copying', { max: 40 }),
    nameLabel: text('Name field', { max: 40 }),
    namePlaceholder: text('Name example', { max: 60 }),
    emailLabel: text('Email field', { max: 40 }),
    emailPlaceholder: text('Email example', { max: 60 }),
    messageLabel: text('Message field', { max: 40 }),
    messagePlaceholder: text('Message example', { max: 120 }),
    submitLabel: text('Send button', { max: 40 }),
    sendingLabel: text('While sending', { max: 40 }),
    successTitle: text('After sending: title', { max: 80 }),
    successText: textarea('After sending: text', { max: 300, rows: 2 }),
    nameError: text('Error: name missing', { max: 120 }),
    emailError: text('Error: email not valid', { max: 120 }),
    messageError: text('Error: message too short', { max: 120 }),
    sendError: text('Error: could not send', { max: 200 }),
  },
};

const extras = {
  label: 'Loader, cursor and quick contact',
  fields: {
    loaderEnabled: toggle('Show the loading screen', { default: true, section: 'Loading screen', hint: 'Plays once per visit, on the home page only.' }),
    loaderText: text('Text', { max: 40, section: 'Loading screen' }),
    loaderNote: text('Small text', { max: 60, section: 'Loading screen' }),
    loaderSeconds: range('Length', { min: 0.6, max: 3, step: 0.2, default: 1.2, unit: 's', section: 'Loading screen' }),
    loaderColor: pastel('Background', { default: 'lemon', section: 'Loading screen' }),
    cursor: select('Cursor on computers', { options: options({ eyes: 'Googly eyes', dot: 'Glowing dot', name: 'Name tag', none: 'Normal cursor' }), section: 'Cursor' }),
    cursorLabel: text('Name tag text', { max: 24, section: 'Cursor' }),
    dragLabel: text('Name tag on sliders', { max: 24, section: 'Cursor' }),
    quickEnabled: toggle('Show the quick contact button', { default: true, section: 'Quick contact button' }),
    quickIcon: icon('Icon', { default: 'whatsapp', section: 'Quick contact button' }),
    quickLabel: text('Name', { max: 40, section: 'Quick contact button', hint: 'Read out by screen readers and shown on hover.' }),
    quickHref: link('Goes to', { section: 'Quick contact button', hint: 'For WhatsApp use https://wa.me/ followed by the number.' }),
    quickSide: select('Side', { options: options({ right: 'Right', left: 'Left' }), section: 'Quick contact button' }),
  },
};

const seo = {
  label: 'Search and sharing',
  fields: {
    title: text('Home page title', { max: 70, hint: 'Shown in browser tabs and search results.' }),
    titleTemplate: text('Title pattern for other pages', { max: 80, hint: '{page} and {site} are filled in for you.' }),
    description: textarea('Description', { max: 200, rows: 3 }),
    shareImage: image('Image shown when shared', { hint: 'Best at 1200 × 630 pixels.' }),
    indexing: toggle('Let search engines list the site', { default: true }),
    keywords: list('Keywords', { max: 40, maxItems: 15 }),
    twitter: text('X username', { max: 30 }),
  },
};

const label = (name, max = 120) => text(name, { max });

const siteText = {
  label: 'Site text',
  fields: {
    skipLink: { ...label('Skip link'), section: 'Reading aloud', hint: 'Heard by keyboard and screen reader users.' },
    navName: { ...label('Navigation name'), section: 'Reading aloud' },
    homeLink: { ...label('Logo link'), section: 'Reading aloud' },
    close: { ...label('Close'), section: 'Reading aloud' },
    previous: { ...label('Previous'), section: 'Reading aloud' },
    next: { ...label('Next'), section: 'Reading aloud' },
    enlarge: { ...label('Enlarge image'), section: 'Reading aloud' },
    viewer: { ...label('Image viewer'), section: 'Reading aloud' },
    sliderName: { ...label('Before/after slider'), section: 'Reading aloud' },
    newTab: { ...label('Opens in a new tab'), section: 'Reading aloud' },
    loading: { ...label('Loading'), section: 'Reading aloud' },
    imageCount: { ...label('Image position'), section: 'Reading aloud', hint: '{current} and {total} are filled in.' },
    pause: { ...label('Pause moving text'), section: 'Reading aloud' },
    resume: { ...label('Play moving text'), section: 'Reading aloud' },
    allFilter: { ...label('Filter: everything'), section: 'Projects' },
    filterName: { ...label('Filter group name'), section: 'Projects' },
    noProjects: { ...label('No projects yet', 200), section: 'Projects' },
    onThisPage: { ...label('On this page'), section: 'Case studies' },
    nextProject: { ...label('Next project'), section: 'Case studies' },
    allProjects: { ...label('Back to projects'), section: 'Case studies' },
    clientLabel: { ...label('Client'), section: 'Case studies' },
    roleLabel: { ...label('Role'), section: 'Case studies' },
    timelineLabel: { ...label('Timeline'), section: 'Case studies' },
    yearLabel: { ...label('Year'), section: 'Case studies' },
    typeLabel: { ...label('Project type'), section: 'Case studies' },
    platformLabel: { ...label('Platform'), section: 'Case studies' },
    industryLabel: { ...label('Industry'), section: 'Case studies' },
    toolsLabel: { ...label('Tools'), section: 'Case studies' },
    previewNote: { ...label('Preview notice', 200), section: 'Case studies' },
    playVideo: { ...label('Play video'), section: 'Case studies' },
    openPrototype: { ...label('Open prototype'), section: 'Case studies' },
    missingTitle: { ...label('Page not found: title'), section: 'Errors' },
    missingText: { ...label('Page not found: text', 300), section: 'Errors' },
    missingCode: { ...label('Page not found: large text', 20), section: 'Errors' },
    missingProjectTitle: { ...label('Project not found: title'), section: 'Errors' },
    missingProjectText: { ...label('Project not found: text', 300), section: 'Errors' },
    homeButton: { ...label('Button to the home page'), section: 'Errors' },
    projectsButton: { ...label('Button to projects'), section: 'Errors' },
    errorTitle: { ...label('Something failed: title'), section: 'Errors' },
    errorText: { ...label('Something failed: text', 300), section: 'Errors' },
    retry: { ...label('Try again button'), section: 'Errors' },
    signInTitle: { ...label('Preview needs sign-in: title'), section: 'Errors' },
    signInText: { ...label('Preview needs sign-in: text', 200), section: 'Errors' },
    signInButton: { ...label('Sign-in button'), section: 'Errors' },
  },
};

export const SETTINGS = { brand, theme, navigation, footer, contact, extras, seo, text: siteText };
export const SETTING_GROUPS = Object.keys(SETTINGS);
