import { Fragment } from 'react';
import { parseInline, parseRichText } from '../../shared/cms/richtext.js';
import SmartLink from './SmartLink';

const TAGS = {
  bold: ({ children }) => <strong>{children}</strong>,
  mark: ({ children }) => <mark>{children}</mark>,
  accent: ({ children }) => <em className="accent-text">{children}</em>,
  code: ({ children }) => <code>{children}</code>,
};

/** Text with the small formatting marks (**bold**, *accent*, ==mark==) and line breaks. */
export const Inline = ({ text }) =>
  String(text ?? '').split('\n').map((line, row) => (
    <Fragment key={row}>
      {row > 0 && <br />}
      {parseInline(line).map((part, index) => {
        if (part.type === 'link') return <SmartLink key={index} href={part.href} className="text-link">{part.text}</SmartLink>;
        const Tag = TAGS[part.type];
        return Tag ? <Tag key={index}>{part.text}</Tag> : part.text;
      })}
    </Fragment>
  ));

/** Longer text: headings, paragraphs, lists and quotes. `level` is the first heading level. */
export const RichText = ({ text, level = 3, className = '' }) => {
  const blocks = parseRichText(text);
  if (!blocks.length) return null;
  return (
    <div className={`prose ${className}`}>
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          const Tag = `h${Math.min(6, block.level - 2 + level)}`;
          return <Tag key={index} className="title"><Inline text={block.text} /></Tag>;
        }
        if (block.type === 'paragraph') return <p key={index}><Inline text={block.lines.join('\n')} /></p>;
        if (block.type === 'quote') return <blockquote key={index}><Inline text={block.lines.join('\n')} /></blockquote>;
        const List = block.type === 'numbers' ? 'ol' : 'ul';
        return <List key={index}>{block.lines.map((line, row) => <li key={row}><Inline text={line} /></li>)}</List>;
      })}
    </div>
  );
};
