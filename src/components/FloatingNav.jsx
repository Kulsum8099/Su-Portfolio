import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { CONTACT_LINK } from '../../shared/cms/links.js';
import { useSite, useText } from '../lib/siteStore';
import Icon from './Icon';
import Picture from './Picture';
import SmartLink from './SmartLink';

const parts = (href) => {
  const [path, hash = ''] = href.split('#');
  return { path: path || '/', hash };
};

/** The link for the section on screen, or for the current page. */
function useActiveLink(links) {
  const { pathname } = useLocation();
  const [section, setSection] = useState('');
  const here = links.map((link) => parts(link.href)).filter((link) => link.path === pathname && link.hash).map((link) => link.hash).join(' ');

  useEffect(() => {
    if (!here) return;
    const ids = here.split(' ');
    // The active section is the last one that starts above mid-screen.
    const update = () => {
      const line = window.innerHeight * 0.45;
      const current = ids.findLast((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < line);
      setSection(current ?? ids[0]);
    };
    let timer = 0;
    const onScroll = () => {
      timer ||= setTimeout(() => {
        timer = 0;
        update();
      }, 120);
    };
    // Sections below the first screen arrive a moment later.
    const later = setTimeout(update, 800);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scrollend', update);
    return () => {
      clearTimeout(timer);
      clearTimeout(later);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('scrollend', update);
    };
  }, [here]);

  const exact = links.findIndex((link) => {
    const { path, hash } = parts(link.href);
    if (link.href === CONTACT_LINK) return false;
    if (hash) return path === pathname && hash === (section || here.split(' ')[0]);
    return path === pathname || (path !== '/' && pathname.startsWith(`${path}/`));
  });
  // On /projects, a link to the home page's #projects section still fits best.
  return exact >= 0 ? exact : links.findIndex((link) => parts(link.href).hash === pathname.split('/')[1]);
}

function useHidden(enabled) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let last = window.scrollY;
    const onScroll = () => {
      const now = window.scrollY;
      if (Math.abs(now - last) < 8) return;
      setHidden(now > last && now > 240);
      last = now;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      setHidden(false);
    };
  }, [enabled]);
  return hidden;
}

/** Floating navigation. Position, glass and labels are set in Admin → Navigation. */
const FloatingNav = ({ position }) => {
  const { settings: { navigation: nav, brand } } = useSite();
  const text = useText();
  const active = useActiveLink(nav.links);
  const hidden = useHidden(nav.behaviour === 'hide');
  const list = useRef(null);

  // On small screens the row can scroll sideways; keep the active item in view.
  useEffect(() => {
    const item = list.current?.children[active];
    if (!item) return;
    const { offsetLeft, offsetWidth, parentElement: row } = item;
    row.scrollTo({ left: offsetLeft - (row.clientWidth - offsetWidth) / 2 });
  }, [active]);

  if (position === 'none' || (!nav.links.length && !nav.showButton)) return null;
  const labels = nav.showIcons ? nav.labels : 'always';
  return (
    <nav className="nav" data-position={position} data-style={nav.style} data-labels={labels} data-hidden={hidden || undefined} aria-label={text.navName}>
      {nav.showLogo && (
        <SmartLink href="/#home" className="nav-logo" aria-label={text.homeLink}>
          {brand.logoImage.url ? <Picture image={brand.logoImage} sizes="80px" alt="" /> : brand.logoText.slice(0, 2)}
        </SmartLink>
      )}
      <ul ref={list}>
        {nav.links.map((link, index) => (
          <li key={index}>
            <SmartLink
              href={link.href}
              className={`nav-item c-${link.color} ${index === active ? 'active' : ''}`}
              aria-current={index === active ? (parts(link.href).hash ? 'location' : 'page') : undefined}
            >
              {nav.showIcons && <span className="nav-icon"><Icon name={link.icon} /></span>}
              <span className="nav-label">{link.label}</span>
            </SmartLink>
          </li>
        ))}
      </ul>
      {nav.showButton && nav.buttonLabel && <SmartLink href={nav.buttonHref} className="nav-button">{nav.buttonLabel}</SmartLink>}
    </nav>
  );
};

export default FloatingNav;
