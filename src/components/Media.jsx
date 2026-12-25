// Galleries and videos, shared by page sections and case studies.
import { useState } from 'react';
import { parseEmbed } from '../../shared/cms/links.js';
import { useText } from '../lib/siteStore';
import { FilmFrames } from '../sections/projects';
import Icon from './Icon';
import Lightbox from './Lightbox';
import Picture from './Picture';

export const GalleryView = ({ images, layout = 'grid', hint }) => {
  const [open, setOpen] = useState(null);
  const text = useText();
  if (!images.length) return null;
  return (
    <div className={`gallery gallery-${layout}`}>
      {layout === 'film' ? (
        <div className="contact-sheet"><FilmFrames images={images} onPick={setOpen} label={text.enlarge} /></div>
      ) : (
        <ul tabIndex={layout === 'carousel' ? 0 : undefined}>
          {images.map(({ image, caption }, index) => (
            <li key={index}>
              <figure>
                <button type="button" onClick={() => setOpen(index)} aria-label={`${text.enlarge}: ${image.alt || caption || index + 1}`}>
                  <Picture image={image} sizes="(min-width: 1000px) 45vw, 92vw" />
                </button>
                {caption && <figcaption className="small soft">{caption}</figcaption>}
              </figure>
            </li>
          ))}
        </ul>
      )}
      {hint && <p className="small soft gallery-hint">{hint}</p>}
      <Lightbox images={images} index={open} onClose={() => setOpen(null)} onChange={setOpen} />
    </div>
  );
};

/** Nothing is requested from YouTube, Vimeo or Figma until the visitor presses play. */
export const VideoPlayer = ({ url, title, poster, caption, prototype = false }) => {
  const [playing, setPlaying] = useState(false);
  const text = useText();
  const video = parseEmbed(url);
  if (!video) return null;
  const label = prototype ? text.openPrototype : text.playVideo;
  const query = { youtube: '?autoplay=1&rel=0', vimeo: '?autoplay=1' }[video.provider] ?? '';
  return (
    <figure className="video">
      <div className="video-box" data-kind={video.provider}>
        {!playing ? (
          <button type="button" onClick={() => setPlaying(true)} aria-label={title ? `${label}: ${title}` : label}>
            <Picture image={poster} sizes="(min-width: 1000px) 900px, 92vw" alt="" />
            <span className="video-play"><Icon name="play" /></span>
            <span className="video-label">{label}</span>
          </button>
        ) : video.provider === 'file' ? (
          <video src={video.embed} controls autoPlay playsInline />
        ) : (
          <iframe src={video.embed + query} title={title || label} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen />
        )}
      </div>
      {caption && <figcaption className="small soft">{caption}</figcaption>}
    </figure>
  );
};
