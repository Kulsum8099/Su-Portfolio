import { parseInline } from '../../../shared/cms/richtext';

const Inline = ({ text }) =>
  parseInline(text).map((part, index) => {
    const key = `${index}-${part.type}`;
    if (part.type === 'bold') return <strong key={key}>{part.text}</strong>;
    if (part.type === 'accent') return <em key={key} className="font-serif">{part.text}</em>;
    if (part.type === 'mark') return <mark key={key} className="rounded bg-lemon px-1 text-ink">{part.text}</mark>;
    if (part.type === 'code') return <code key={key}>{part.text}</code>;
    if (part.type === 'link') return <span key={key} className="link">{part.text}</span>;
    return <span key={key}>{part.text}</span>;
  });

const Block = ({ block }) => {
  if (block.type === 'heading') return <h4><Inline text={block.text} /></h4>;
  if (block.type === 'paragraph') return <p className="whitespace-pre-line"><Inline text={block.lines.join('\n')} /></p>;
  if (block.type === 'quote') return <blockquote><Inline text={block.lines.join(' ')} /></blockquote>;
  const List = block.type === 'numbers' ? 'ol' : 'ul';
  return <List>{block.lines.map((line, index) => <li key={`${index}-${line}`}><Inline text={line} /></li>)}</List>;
};

const RichPreview = ({ blocks }) => (
  <div className="adm-prose">
    {blocks.length ? blocks.map((block, index) => <Block key={`${index}-${block.type}`} block={block} />) : <p className="text-mute">Nothing written yet.</p>}
  </div>
);

export default RichPreview;
