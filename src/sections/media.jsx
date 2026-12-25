// Free text, image with text, galleries and video.
import { Buttons } from '../components/Button';
import { GalleryView, VideoPlayer } from '../components/Media';
import Picture from '../components/Picture';
import { RichText } from '../components/Text';
import Section, { SectionHead } from './Section';

export const RichTextSection = ({ entry }) => (
  <Section entry={entry} className={`text-section align-${entry.data.align}`}>
    <div className="wrap narrow">
      <SectionHead data={entry.data} start={entry.data.align === 'left'} />
      <RichText text={entry.data.body} level={3} />
      <Buttons items={entry.data.buttons} center={entry.data.align === 'center'} />
    </div>
  </Section>
);

export const MediaText = ({ entry }) => (
  <Section entry={entry} className="media-text">
    <div className="wrap media-text-grid" data-side={entry.data.side}>
      <div className="card media-text-image"><Picture image={entry.data.image} sizes="(min-width: 900px) 46vw, 92vw" /></div>
      <div><SectionHead data={entry.data} start /><RichText text={entry.data.body} /><Buttons items={entry.data.buttons} /></div>
    </div>
  </Section>
);

export const Gallery = ({ entry }) => (
  <Section entry={entry}><div className="wrap"><SectionHead data={entry.data} /><GalleryView images={entry.data.images} layout={entry.variant} /></div></Section>
);

export const Video = ({ entry }) => (
  <Section entry={entry}><div className="wrap"><SectionHead data={entry.data} /><VideoPlayer {...entry.data} /></div></Section>
);
