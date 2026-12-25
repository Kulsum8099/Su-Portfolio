import { use } from 'react';
import { Label, Doodles } from '../components/Decor';
import Picture from '../components/Picture';
import { Inline } from '../components/Text';
import { PlaceContext } from './place';

const DARK = new Set(['dark', 'glow']);

const isLight = (hex) => {
  const value = Number.parseInt(hex.slice(1), 16);
  return 0.299 * (value >> 16) + 0.587 * ((value >> 8) & 255) + 0.114 * (value & 255) > 140;
};

/** Background, spacing, colours and link name shared by every section. */
const Section = ({ entry, className = '', children, ref, style }) => {
  const { index } = use(PlaceContext);
  const { data } = entry;
  const landscape = data.background === 'landscape' && data.backgroundImage.url;
  const dark = DARK.has(data.background) || (data.background === 'custom' && data.backgroundColor && !isLight(data.backgroundColor));
  const tone = data.textTone === 'auto' ? (dark ? 'light' : 'dark') : data.textTone;
  return (
    <section
      ref={ref}
      id={entry.anchor || undefined}
      data-section-id={entry.id}
      data-type={entry.type}
      className={`section bg-${data.background} space-${data.spacing} ${tone === 'light' ? 'tone-light' : ''} ${index === 0 ? 'page-first' : ''} ${className}`}
      style={{ '--section-color': data.backgroundColor || undefined, '--overlay': landscape ? data.overlay / 100 : undefined, ...style }}
    >
      {landscape && <div className="section-bg"><Picture image={data.backgroundImage} priority={index === 0} alt="" /></div>}
      {data.doodles && !dark && !landscape && <Doodles seed={index} />}
      {children}
    </section>
  );
};

export const Heading = ({ text, className = '', id }) => {
  const { index } = use(PlaceContext);
  if (!text) return null;
  const Tag = index === 0 ? 'h1' : 'h2';
  return <Tag id={id} className={`heading ${className}`}><Inline text={text} /></Tag>;
};

/** Heading for an item in a section: one level below the section's own. */
export const ItemTitle = ({ children, ...rest }) => {
  const { index } = use(PlaceContext);
  const Tag = index === 0 ? 'h2' : 'h3';
  return <Tag {...rest}>{children}</Tag>;
};

export const SectionHead = ({ data, start = false, children }) =>
  data.chip?.text || data.heading || data.intro || children ? (
    <header className={`section-head ${start ? 'start' : ''} ${data.chip?.text && data.chip.style === 'sticker' ? 'has-sticker' : ''}`}>
      <Label chip={data.chip} />
      <Heading text={data.heading} />
      {data.intro && <p className="lead"><Inline text={data.intro} /></p>}
      {children}
    </header>
  ) : null;

export default Section;
