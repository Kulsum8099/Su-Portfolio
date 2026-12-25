// Picks the right file for the size an image is shown at. Uploads are resized
// by the API; the site's own images have copies made by `npm run assets:images`.
import staticImages from './staticImages.json';

const UPLOAD = /^\/api\/images\/[a-f0-9]{32}$/;
const WIDTHS = [96, 240, 480, 768, 1080, 1440, 1920];

/** Widths available for `image`, smaller than or equal to the original. */
function widthsFor(image) {
  if (UPLOAD.test(image.url)) {
    const natural = image.width ?? 1920;
    const smaller = WIDTHS.filter((width) => width < natural);
    const next = WIDTHS.find((width) => width >= natural);
    return next ? [...smaller, next] : smaller;
  }
  return staticImages[image.url] ?? [];
}

const fileFor = (url, width, format) =>
  UPLOAD.test(url) ? `${url}?w=${width}&f=${format}` : url.replace(/^\/images\/(.+)\.\w+$/, `/images/_opt/$1-${width}.${format}`);

const realWidth = (image, width) => Math.min(width, image.width ?? width);

/** srcset strings per format, or null when only the original exists. */
export function sourcesFor(image) {
  const widths = widthsFor(image);
  if (!widths.length) return null;
  const set = (format) => widths.map((width) => `${fileFor(image.url, width, format)} ${realWidth(image, width)}w`).join(', ');
  return { avif: set('avif'), webp: set('webp') };
}

/** One address close to `width`, for thumbnails and CSS backgrounds. */
export function imageAt(image, width, format = 'webp') {
  const widths = widthsFor(image);
  if (!widths.length) return image.url;
  return fileFor(image.url, widths.find((item) => item >= width) ?? widths.at(-1), format);
}

export const focusPosition = (image) => (image.focus && image.focus !== 'center' ? image.focus : undefined);
