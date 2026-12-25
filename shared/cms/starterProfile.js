// Starting profile for a new database (see starter.js). Edit the live copy in
// Admin → Profile. The experience, education and certificates were carried over
// from the earlier hard-coded résumé: review them and remove anything that is
// not accurate.
export const starterProfile = {
  name: 'Umme Kulsum Suriya',
  role: 'UX-UI Designer',
  email: 'kulsumsuraiya44@gmail.com',
  phone: '+88 01904711808',
  website: 'https://uxwithkulsum.vercel.app',
  linkedin: 'https://www.linkedin.com/in/umme-kulsum-suraiya/',
  availability: 'Usually responds within 24 hours',
  aboutQuote: 'If you hire me, you save two lives!',
  socials: [],

  experience: [
    { title: 'Product Designer', organization: 'Swift Money - Hogobie tech pvt. ltd.', period: '2022-2024' },
    { title: 'Design Lead (UX/UI and Branding)', organization: 'Uplifters Design Studio', period: '2022-2024' },
    {
      title: '50+ Freelance Projects as UI/UX Brand Designer Globally',
      organization: 'For multiple startups and Businesses',
      period: '2018-2022',
    },
    { title: 'Product Designer - Savart', organization: 'AD square media', period: '2021' },
    { title: 'Branding and Advertising', organization: 'AD square media', period: '2019-2020' },
    { title: 'Specialov (Date organiser)', organization: 'Founder', period: '2021' },
  ],

  education: [
    {
      degree: 'B.sc Media Graphics and Animation',
      institution: 'Yahwantrao Chavan University',
      location: 'Pune, Maharashtra',
      period: '2019-2022',
    },
    {
      degree: 'Advanced Diploma in Visual Communication Design',
      institution: 'Design media and Edutalment School',
      location: 'Pune, Maharashtra',
      period: '2019-2022',
    },
    {
      degree: 'Product Design Foundation',
      institution: 'Unitedworld Institute Of Design (UID)',
      location: 'Ahmedabad, Gujrat',
      period: '2018-2019',
    },
  ],

  certifications: [
    { title: 'HFI - Certified Usability Analyst (CUA)', issuer: 'HFI (Human Factor International)' },
    { title: 'User experience and Interface Design', issuer: 'Midas Multimedia, Pune' },
    { title: 'Google UX Design Professional Certificate', issuer: 'Coursera | Google' },
  ],

  skills: [
    'UX Research',
    'Interface Design',
    'Usability',
    'Design Systems',
    'Wireframing',
    'Prototyping',
    'User Testing',
    'Identity Design',
    'Basic HTML & CSS',
  ],

  // Tools without an icon show the short label instead.
  tools: [
    { name: 'Figma', icon: 'figma', abbr: '', color: '#A259FF', category: 'Design', note: 'Where every project lives' },
    { name: 'Illustrator', icon: '', abbr: 'Ai', color: '#FF9A00', category: 'Graphics', note: 'Logos and icons' },
    { name: 'Photoshop', icon: '', abbr: 'Ps', color: '#31A8FF', category: 'Graphics', note: 'Photos and mock-ups' },
    { name: 'Miro', icon: 'miro', abbr: '', color: '#FFD02F', category: 'Research', note: 'Workshops and user flows' },
    { name: 'After Effects', icon: '', abbr: 'Ae', color: '#9999FF', category: 'Motion', note: 'Interface animation' },
    { name: 'Premiere Pro', icon: '', abbr: 'Pr', color: '#9999FF', category: 'Motion', note: 'Case study videos' },
    { name: 'XD', icon: '', abbr: 'Xd', color: '#FF61F6', category: 'Design', note: 'Quick click-throughs' },
    { name: 'ChatGPT', icon: 'openai', abbr: '', color: '#10A37F', category: 'Research', note: 'Sorting notes and drafts' },
  ],
};
