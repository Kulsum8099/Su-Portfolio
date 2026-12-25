import { focusPosition, sourcesFor } from '../lib/images';

// Beyond two pixels per point nobody sees a difference, but a photo doubles in weight.
const density = Math.min(1, 2 / (window.devicePixelRatio || 1));
const capped = (sizes) =>
  density === 1 ? sizes : sizes.split(', ').map((entry) => entry.replace(/\S+$/, (width) => `calc(${width} * ${density.toFixed(2)})`)).join(', ');

/**
 * A responsive image from the CMS. Width and height are always set so nothing
 * moves when it arrives. `sizes` says how wide it is shown.
 */
const Picture = ({ image, sizes = '100vw', className, priority = false, alt, onLoad }) => {
  if (!image?.url) return null;
  const sources = sourcesFor(image);
  const position = focusPosition(image);
  return (
    <picture className={className}>
      {sources && <source type="image/avif" srcSet={sources.avif} sizes={capped(sizes)} />}
      {sources && <source type="image/webp" srcSet={sources.webp} sizes={capped(sizes)} />}
      <img
        src={image.url}
        alt={alt ?? image.alt ?? ''}
        width={image.width ?? undefined}
        height={image.height ?? undefined}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        draggable={false}
        style={position && { objectPosition: position }}
        onLoad={onLoad}
      />
    </picture>
  );
};

export default Picture;
