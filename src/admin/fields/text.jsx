import { useRef, useState } from 'react';
import { parseRichText } from '../../../shared/cms/richtext';
import { parseEmbed } from '../../../shared/cms/links';
import { Field } from './shell';
import RichPreview from './RichPreview';

const LIMIT = { text: 200, textarea: 2000, richtext: 12000 };
const counterFor = (def, value) => {
  const max = def.max ?? LIMIT[def.type];
  return value.length > max * 0.8 ? { length: value.length, max } : null;
};

export const TextField = ({ def, path, value, onChange }) => (
  <Field path={path} def={def} onChange={onChange} counter={counterFor(def, value)}>
    {({ props, change }) => <input {...props} type="text" className="input" value={value} onChange={(event) => change(event.target.value)} />}
  </Field>
);

export const TextareaField = ({ def, path, value, onChange }) => (
  <Field path={path} def={def} onChange={onChange} counter={counterFor(def, value)}>
    {({ props, change }) => (
      <textarea {...props} className="input" style={{ '--rows': def.rows ?? 3 }} value={value} onChange={(event) => change(event.target.value)} />
    )}
  </Field>
);

// wrap: put marks around the selection. line: put a mark before each line.
const TOOLS = [
  { label: 'Bold', text: 'B', className: 'font-extrabold', wrap: ['**', '**'], sample: 'bold text' },
  { label: 'Accent font', text: 'I', className: 'italic font-serif', wrap: ['*', '*'], sample: 'accent text' },
  { label: 'Highlight', text: 'H', className: 'bg-lemon rounded px-1.5', wrap: ['==', '=='], sample: 'highlighted text' },
  { label: 'Link', text: 'Link', wrap: ['[', '](https://)'], sample: 'link text' },
  { label: 'Heading', text: 'Heading', line: () => '## ' },
  { label: 'Bulleted list', text: '•', line: () => '- ' },
  { label: 'Numbered list', text: '', className: "before:content-['1.']", line: (index) => `${index + 1}. ` },
  { label: 'Quote', text: 'Quote', line: () => '> ' },
];

export const RichTextField = ({ def, path, value, onChange }) => {
  const area = useRef(null);
  const [preview, setPreview] = useState(false);

  const apply = (tool, change) => {
    const { selectionStart: start, selectionEnd: end } = area.current;
    let next;
    let from;
    let to;
    if (tool.wrap) {
      const [open, close] = tool.wrap;
      const picked = value.slice(start, end) || tool.sample;
      next = value.slice(0, start) + open + picked + close + value.slice(end);
      from = start + open.length;
      to = from + picked.length;
    } else {
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const lines = value.slice(lineStart, end).split('\n').map((line, index) => tool.line(index) + line.replace(/^(#{2,4}|[-*>]|\d+[.)])\s+/, ''));
      const block = lines.join('\n');
      next = value.slice(0, lineStart) + block + value.slice(end);
      from = lineStart + block.length;
      to = from;
    }
    change(next);
    requestAnimationFrame(() => {
      area.current?.focus();
      area.current?.setSelectionRange(from, to);
    });
  };

  return (
    <Field path={path} def={def} onChange={onChange} counter={counterFor(def, value)}>
      {({ props, change }) => (
        <>
          <div role="toolbar" aria-label={`Formatting for ${def.label}`} className="mb-1.5 flex flex-wrap gap-0.5">
            {TOOLS.map((tool) => (
              <button key={tool.label} type="button" className="btn btn-ghost btn-sm min-w-9 px-2" aria-label={tool.label} title={tool.label} disabled={preview} onClick={() => apply(tool, change)}>
                <span className={tool.className}>{tool.text}</span>
              </button>
            ))}
            <button type="button" className="btn btn-secondary btn-sm ml-auto" aria-pressed={preview} onClick={() => setPreview((on) => !on)}>
              {preview ? 'Write' : 'Show result'}
            </button>
          </div>
          {preview ? (
            <div id={props.id} tabIndex={-1} className="min-h-24 rounded-xl bg-canvas p-4">
              <RichPreview blocks={parseRichText(value)} />
            </div>
          ) : (
            <textarea {...props} ref={area} className="input" style={{ '--rows': def.rows ?? 6 }} value={value} onChange={(event) => change(event.target.value)} />
          )}
        </>
      )}
    </Field>
  );
};

const PROVIDERS = { youtube: 'YouTube video', vimeo: 'Vimeo video', figma: 'Figma file', file: 'Video file' };

export const VideoField = ({ def, path, value, onChange }) => {
  const found = parseEmbed(value);
  return (
    <Field path={path} def={{ ...def, hint: def.hint ?? 'YouTube, Vimeo, Figma, or a direct .mp4 or .webm address.' }} onChange={onChange}>
      {({ props, change }) => (
        <>
          <input {...props} type="url" inputMode="url" className="input" placeholder="https://" value={value} onChange={(event) => change(event.target.value.trim())} />
          {found && <p className="mt-1 text-sm font-semibold text-success">{PROVIDERS[found.provider]} recognised</p>}
        </>
      )}
    </Field>
  );
};
