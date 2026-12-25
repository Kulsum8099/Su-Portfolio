// Page titles, descriptions and sharing images, for the browser and for link
// previews alike.
import { plainText } from './richtext.js';

const absolute = (url, origin) => (url ? (url.startsWith('/') ? origin + url : url) : '');

export function pageMeta(site, { page, project, path = '/', origin = '', name = '' }) {
  const { seo, brand } = site.settings;
  const home = page?.slug === 'home';
  const custom = project?.seo ?? page?.seo ?? {};
  const own = custom.title || project?.title || page?.title || name;
  const title =
    home || !own
      ? custom.title || seo.title || brand.siteName
      : (seo.titleTemplate || '{page}').replaceAll('{page}', own).replaceAll('{site}', brand.siteName);
  const image = [custom.image, project?.coverImage, seo.shareImage].find((entry) => entry?.url);
  return {
    title,
    description: plainText(custom.description || project?.summary || seo.description),
    image: absolute(image?.url, origin),
    imageAlt: image?.alt ?? '',
    url: origin + path,
    twitter: seo.twitter ? `@${seo.twitter.replace(/^@/, '')}` : '',
    keywords: seo.keywords.join(', '),
    noIndex: !seo.indexing || custom.noIndex === true || (!page && !project),
  };
}
