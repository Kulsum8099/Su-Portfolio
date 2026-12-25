import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { pageMeta } from '../../shared/cms/meta.js';
import { useSite } from './siteStore';

function set(selector, tag, attributes) {
  let element = document.head.querySelector(selector);
  const [name, value] = Object.entries(attributes).at(-1);
  if (!value) return element?.remove();
  if (!element) {
    element = document.head.appendChild(document.createElement(tag));
    for (const [key, content] of Object.entries(attributes)) element.setAttribute(key, content);
  }
  element.setAttribute(name, value);
}

/** Title, description and sharing tags for the page on screen. */
export function usePageMeta({ page, project, name }) {
  const site = useSite();
  const { pathname } = useLocation();
  useEffect(() => {
    const meta = pageMeta(site, { page, project, name, path: pathname, origin: window.location.origin });
    document.title = meta.title;
    const named = { description: meta.description, keywords: meta.keywords, robots: meta.noIndex ? 'noindex' : '', 'twitter:card': 'summary_large_image', 'twitter:site': meta.twitter };
    for (const [key, content] of Object.entries(named)) set(`meta[name="${key}"]`, 'meta', { name: key, content });
    const open = { 'og:type': project ? 'article' : 'website', 'og:site_name': site.settings.brand.siteName, 'og:title': meta.title, 'og:description': meta.description, 'og:url': meta.url, 'og:image': meta.image, 'og:image:alt': meta.imageAlt };
    for (const [key, content] of Object.entries(open)) set(`meta[property="${key}"]`, 'meta', { property: key, content });
    set('link[rel="canonical"]', 'link', { rel: 'canonical', href: meta.url });
  }, [site, page, project, name, pathname]);
}
