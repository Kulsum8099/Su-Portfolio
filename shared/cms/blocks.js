// Case study blocks. A case study is an ordered list of these; none are
// required, and any can be added, hidden, moved or removed.
import {
  color, icon, image, items, link, list, options, range, richtext, select, text, textarea, videoUrl,
} from './fields.js';
import { compareFields, pastel } from './sections.js';

const caption = text('Caption', { max: 300 });
const width = select('Width', {
  tab: 'design',
  options: options({ normal: 'Normal', text: 'Text width', wide: 'Wide' }),
});

export const BLOCKS = {
  heading: {
    label: 'Chapter heading',
    icon: 'type',
    group: 'Text',
    description: 'Starts a chapter and appears in “On this page”.',
    fields: {
      label: text('Small label', { max: 40 }),
      title: text('Heading', { required: true, max: 140 }),
      text: textarea('Introduction', { max: 800, rows: 3 }),
    },
  },
  richText: {
    label: 'Text',
    icon: 'align-left',
    group: 'Text',
    fields: { body: richtext('Text', { required: true, max: 12000 }) },
  },
  quote: {
    label: 'Quote',
    icon: 'quote',
    group: 'Text',
    fields: { quote: textarea('Quote', { required: true, max: 600 }), by: text('Said by', { max: 120 }) },
  },
  callout: {
    label: 'Highlighted note',
    icon: 'lightbulb',
    group: 'Text',
    fields: {
      icon: icon('Icon', { default: 'lightbulb' }),
      title: text('Title', { max: 120 }),
      text: textarea('Text', { required: true, max: 1200 }),
      color: pastel('Colour', { default: 'yellow' }),
    },
  },
  list: {
    label: 'List',
    icon: 'list-checks',
    group: 'Text',
    fields: {
      title: text('Title', { max: 120 }),
      items: list('Entries', { max: 400, maxItems: 30 }),
      style: select('Style', { options: options({ check: 'Ticks', number: 'Numbers', dot: 'Dots' }) }),
    },
  },
  image: {
    label: 'Image',
    icon: 'image',
    group: 'Media',
    fields: {
      image: image('Image', { required: true }),
      caption,
      frame: select('Frame', { options: options({ none: 'None', paper: 'Paper', browser: 'Browser window', phone: 'Phone', tablet: 'Tablet' }) }),
      width,
      background: pastel('Background', { tab: 'design', default: 'white' }),
    },
  },
  gallery: {
    label: 'Gallery',
    icon: 'grid',
    group: 'Media',
    fields: {
      layout: select('Layout', { options: options({ grid: 'Grid', carousel: 'Sideways row', film: 'Film frames' }) }),
      images: items('Images', { of: { image: image('Image', { required: true }), caption }, maxItems: 30, itemName: 'image' }),
      hint: text('Hint under the images', { max: 80 }),
      width,
    },
  },
  video: {
    label: 'Video',
    icon: 'video',
    group: 'Media',
    fields: {
      url: videoUrl('Video link', { required: true }),
      title: text('Video title', { max: 120 }),
      poster: image('Cover image', { decorative: true }),
      caption,
      width,
    },
  },
  comparison: {
    label: 'Before/after slider',
    icon: 'chevrons-horizontal',
    group: 'Media',
    fields: { ...compareFields, caption, width },
  },
  prototype: {
    label: 'Prototype',
    icon: 'play',
    group: 'Media',
    description: 'An interactive Figma prototype that loads when opened.',
    fields: {
      url: videoUrl('Figma link', { required: true }),
      title: text('Title', { max: 120 }),
      poster: image('Cover image', { decorative: true }),
      caption,
      width,
    },
  },
  columns: {
    label: 'Two columns',
    icon: 'layout',
    group: 'Layout',
    fields: {
      leftTitle: text('Left title', { max: 120 }),
      leftText: richtext('Left text', { max: 4000 }),
      leftImage: image('Left image'),
      rightTitle: text('Right title', { max: 120 }),
      rightText: richtext('Right text', { max: 4000 }),
      rightImage: image('Right image'),
    },
  },
  facts: {
    label: 'Project facts',
    icon: 'file-text',
    group: 'Story',
    description: 'Short label and value pairs, such as Role or Timeline.',
    fields: {
      facts: items('Facts', {
        of: { label: text('Label', { required: true, max: 60 }), value: text('Value', { required: true, max: 200 }) },
        maxItems: 12,
        itemName: 'fact',
        titleField: 'label',
      }),
    },
  },
  process: {
    label: 'Process steps',
    icon: 'route',
    group: 'Story',
    fields: {
      steps: items('Steps', {
        of: { title: text('Title', { required: true, max: 120 }), text: textarea('Text', { max: 2000 }), image: image('Image') },
        maxItems: 20,
        itemName: 'step',
        titleField: 'title',
      }),
    },
  },
  features: {
    label: 'Feature cards',
    icon: 'component',
    group: 'Story',
    fields: {
      features: items('Features', {
        of: {
          title: text('Title', { required: true, max: 120 }),
          text: textarea('Text', { max: 2000 }),
          icon: icon('Icon'),
          image: image('Image'),
          color: pastel('Colour', { default: 'white' }),
        },
        maxItems: 20,
        itemName: 'feature',
        titleField: 'title',
      }),
    },
  },
  challenges: {
    label: 'Challenges and solutions',
    icon: 'puzzle',
    group: 'Story',
    fields: {
      challengeLabel: text('Challenge label', { max: 40 }),
      solutionLabel: text('Solution label', { max: 40 }),
      pairs: items('Pairs', {
        of: { challenge: textarea('Challenge', { required: true, max: 1200 }), solution: textarea('Solution', { max: 1200 }) },
        maxItems: 12,
        itemName: 'pair',
        titleField: 'challenge',
      }),
    },
  },
  metrics: {
    label: 'Results in numbers',
    icon: 'chart',
    group: 'Story',
    fields: {
      metrics: items('Results', {
        of: {
          value: text('Number', { max: 16 }),
          label: text('What it means', { required: true, max: 200 }),
          color: pastel('Colour', { default: 'lemon' }),
        },
        maxItems: 12,
        itemName: 'result',
        titleField: 'label',
      }),
    },
  },
  personas: {
    label: 'User personas',
    icon: 'users',
    group: 'Research',
    fields: {
      goalsLabel: text('Goals label', { max: 40 }),
      painsLabel: text('Frustrations label', { max: 40 }),
      personas: items('Personas', {
        of: {
          name: text('Name', { required: true, max: 80 }),
          role: text('Description', { max: 120 }),
          photo: image('Picture'),
          quote: textarea('Quote', { max: 300, rows: 2 }),
          goals: list('Goals', { max: 200, maxItems: 8 }),
          pains: list('Frustrations', { max: 200, maxItems: 8 }),
          color: pastel('Colour', { default: 'pink' }),
        },
        maxItems: 8,
        itemName: 'persona',
        titleField: 'name',
      }),
    },
  },
  journey: {
    label: 'User journey',
    icon: 'map',
    group: 'Research',
    fields: {
      actionLabel: text('Action label', { max: 40 }),
      thoughtLabel: text('Thought label', { max: 40 }),
      moodLabel: text('Mood label', { max: 40 }),
      stages: items('Stages', {
        of: {
          stage: text('Stage', { required: true, max: 60 }),
          action: textarea('What they do', { max: 400, rows: 2 }),
          thought: textarea('What they think', { max: 400, rows: 2 }),
          mood: range('Mood', { min: 1, max: 5, step: 1, default: 3, hint: '1 is low, 5 is high.' }),
        },
        maxItems: 10,
        itemName: 'stage',
        titleField: 'stage',
      }),
    },
  },
  architecture: {
    label: 'Information architecture',
    icon: 'layers',
    group: 'Research',
    description: 'A sitemap: one root and its branches.',
    fields: {
      root: text('Root', { required: true, max: 60 }),
      branches: items('Branches', {
        of: { title: text('Page', { required: true, max: 60 }), children: list('Inside it', { max: 60, maxItems: 12 }) },
        maxItems: 10,
        itemName: 'branch',
        titleField: 'title',
      }),
    },
  },
  table: {
    label: 'Comparison table',
    icon: 'grid',
    group: 'Research',
    fields: {
      caption: text('Table title', { max: 200 }),
      columns: list('Columns', { max: 60, maxItems: 6 }),
      rows: items('Rows', {
        of: { cells: list('Cells', { max: 200, maxItems: 6, keepDuplicates: true }) },
        maxItems: 20,
        itemName: 'row',
      }),
    },
  },
  colors: {
    label: 'Colour palette',
    icon: 'palette',
    group: 'Visual design',
    fields: {
      colors: items('Colours', {
        of: { name: text('Name', { required: true, max: 60 }), value: color('Colour', { default: '#5B6CFF' }), use: text('Used for', { max: 120 }) },
        maxItems: 24,
        itemName: 'colour',
        titleField: 'name',
      }),
    },
  },
  typography: {
    label: 'Typography samples',
    icon: 'type',
    group: 'Visual design',
    fields: {
      samples: items('Samples', {
        of: {
          name: text('Style name', { required: true, max: 60 }),
          sample: text('Sample text', { required: true, max: 120 }),
          details: text('Details', { max: 120 }),
          size: range('Size', { min: 12, max: 72, step: 2, default: 32, unit: 'px' }),
          weight: range('Weight', { min: 300, max: 900, step: 100, default: 600 }),
        },
        maxItems: 12,
        itemName: 'sample',
        titleField: 'name',
      }),
    },
  },
  button: {
    label: 'Button',
    icon: 'pointer',
    group: 'Layout',
    fields: {
      label: text('Button text', { required: true, max: 60 }),
      href: link('Goes to', { required: true }),
      style: select('Style', { options: options({ primary: 'Solid', secondary: 'White', pinned: 'Pinned note' }) }),
    },
  },
  divider: {
    label: 'Space or line',
    icon: 'align-left',
    group: 'Layout',
    fields: {
      style: select('Style', { options: options({ space: 'Empty space', line: 'Line', scribble: 'Scribble' }) }),
      size: select('Size', { options: options({ medium: 'Medium', small: 'Small', large: 'Large' }) }),
    },
  },
};

export const BLOCK_TYPES = Object.keys(BLOCKS);

const heading = (title, label = '') => ({ type: 'heading', data: { title, label } });
const prose = (body) => ({ type: 'richText', data: { body } });

/** Ready-made chapters for the “Add chapter” menu. Editors only start from these. */
export const CHAPTERS = [
  ['Project overview', [prose('What is the product, who is it for, and what was your part in it?'), { type: 'facts', data: { facts: [{ label: 'Role', value: 'UX/UI designer' }, { label: 'Timeline', value: '8 weeks' }] } }]],
  ['Project background', [prose('What was happening before this project started?')]],
  ['Problem statement', [{ type: 'callout', data: { icon: 'target', title: 'The problem', text: 'Describe the problem in one or two sentences.', color: 'pink' } }]],
  ['Goals and objectives', [{ type: 'list', data: { items: ['First goal', 'Second goal'], style: 'check' } }]],
  ['Research and discovery', [prose('How did you learn about the people using it, and what did you find?')]],
  ['User personas', [{ type: 'personas', data: { goalsLabel: 'Goals', painsLabel: 'Frustrations', personas: [{ name: 'Persona name', role: 'Who they are', goals: ['A goal'], pains: ['A frustration'] }] } }]],
  ['User journey', [{ type: 'journey', data: { actionLabel: 'Doing', thoughtLabel: 'Thinking', moodLabel: 'Mood', stages: [{ stage: 'Discover', action: 'What happens first', mood: 3 }, { stage: 'Use', action: 'What happens next', mood: 4 }] } }]],
  ['Information architecture', [{ type: 'architecture', data: { root: 'Home', branches: [{ title: 'Page one', children: ['Detail'] }, { title: 'Page two', children: ['Detail'] }] } }]],
  ['Wireframes', [prose('Explain what the wireframes tested. Then add a gallery or a before/after slider.')]],
  ['Design exploration', [prose('Which directions did you try, and why did you drop some of them?')]],
  ['Visual design system', [{ type: 'colors', data: { colors: [{ name: 'Primary', value: '#5B6CFF', use: 'Buttons' }] } }, { type: 'typography', data: { samples: [{ name: 'Heading', sample: 'A clear heading', details: 'Mona Sans, 700', size: 40, weight: 700 }] } }]],
  ['Final UI designs', [prose('Introduce the final screens. Then add a gallery or framed images.')]],
  ['Prototype and interactions', [prose('Describe the key interactions. Then add a prototype or a video.')]],
  ['Challenges and solutions', [{ type: 'challenges', data: { challengeLabel: 'Challenge', solutionLabel: 'What I did', pairs: [{ challenge: 'What was difficult', solution: 'How you solved it' }] } }]],
  ['Final outcomes', [{ type: 'metrics', data: { metrics: [{ value: '', label: 'What changed because of this work' }] } }]],
  ['Key learnings', [{ type: 'list', data: { items: ['Something you would do again'], style: 'dot' } }]],
].map(([title, blocks]) => ({ title, blocks: [heading(title), ...blocks] }));

// "40% reduction in scheduling time" → value "40%", label "reduction in …"
const METRIC = /^([~≈+]?\d[\d.,]*\s?(?:%|x|×|k|K|M|B)?\+?)\s+(.+)$/;

/** Rebuilds the original fixed case study fields as blocks (used once per project). */
export function blocksFromCaseStudy(caseStudy = {}) {
  const blocks = [];
  const chapter = (title, ...content) => blocks.push(heading(title), ...content);
  if (caseStudy.overview) chapter('Overview', prose(caseStudy.overview));
  if (caseStudy.problem) chapter('The problem', prose(caseStudy.problem));
  if (caseStudy.goals?.length) chapter('Goals', { type: 'list', data: { items: caseStudy.goals, style: 'check' } });
  if (caseStudy.research) chapter('Research', prose(caseStudy.research));
  if (caseStudy.process?.length) {
    chapter('Process', { type: 'process', data: { steps: caseStudy.process.map((step) => ({ title: step.title, text: step.description })) } });
  }
  if (caseStudy.solution) chapter('The solution', prose(caseStudy.solution));
  if (caseStudy.features?.length) {
    chapter('Key features', { type: 'features', data: { features: caseStudy.features.map((item) => ({ title: item.title, text: item.description })) } });
  }
  if (caseStudy.gallery?.length) {
    chapter('Screens', {
      type: 'gallery',
      data: { layout: 'grid', images: caseStudy.gallery.map(({ caption: note, ...shot }) => ({ image: shot, caption: note })) },
    });
  }
  if (caseStudy.outcomes?.length) {
    const colors = ['lemon', 'blue', 'pink', 'green', 'purple', 'yellow'];
    chapter('Outcomes', {
      type: 'metrics',
      data: {
        metrics: caseStudy.outcomes.map((outcome, index) => {
          const match = METRIC.exec(outcome);
          return { value: match?.[1] ?? '', label: match?.[2] ?? outcome, color: colors[index % colors.length] };
        }),
      },
    });
  }
  return blocks.map((block, index) => ({ id: `legacy-${index + 1}`, visible: true, ...block }));
}
