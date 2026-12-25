import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigation, useNavigationType } from 'react-router';
import ContactWindow from '../components/ContactWindow';
import Cursor from '../components/Cursor';
import FloatingNav from '../components/FloatingNav';
import Footer from '../components/Footer';
import Loader from '../components/Loader';
import Picture from '../components/Picture';
import QuickContact from '../components/QuickContact';
import { MotionContext, useMotionLevel } from '../lib/motion';
import { useNavPosition } from '../lib/navPosition';
import { isFramed, isPreview, onPreviewMessage, sendPreview } from '../lib/preview';
import { SiteContext, useSite, useSiteResource } from '../lib/siteStore';
import { themeVariables } from '../lib/theme';
import { UiContext } from '../lib/ui';
import '../styles/site.css';
import '../styles/shell.css';

/** Takes unsaved edits from the admin panel while the site is shown in its preview. */
function usePreviewPatch(site) {
  const [patched, setPatched] = useState(null);
  const base = useRef(site);
  const patch = useRef(null);
  useEffect(() => {
    base.current = site;
    if (!site || !isPreview() || !isFramed()) return;
    let stopped = false;
    const apply = async () => {
      if (!patch.current) return;
      const { applyPreview, publicProject } = await import('../../shared/cms/site.js');
      if (stopped) return;
      const next = applyPreview(base.current, patch.current);
      if (patch.current.project) next.previewProject = publicProject(patch.current.project);
      setPatched(next);
    };
    const stop = onPreviewMessage(({ type, patch: next, id }) => {
      if (type === 'patch') {
        patch.current = { ...patch.current, ...next };
        apply();
      }
      if (type === 'focus') {
        document.querySelector(`[data-section-id="${CSS.escape(id)}"], [data-block-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }
    });
    const select = (event) => {
      const target = event.target.closest('[data-block-id], [data-section-id]');
      if (event.target.closest('a')) event.preventDefault();
      if (target) sendPreview(window.parent, { type: 'select', id: target.dataset.blockId ?? target.dataset.sectionId });
    };
    document.addEventListener('click', select, true);
    sendPreview(window.parent, { type: 'ready' });
    apply();
    return () => {
      stopped = true;
      stop();
      document.removeEventListener('click', select, true);
    };
  }, [site]);
  return patched ?? site;
}

const positions = new Map();

/** New pages start at the top, #links land on their section, Back returns to where you were. */
function useRouteScroll() {
  const location = useLocation();
  const type = useNavigationType();
  const key = useRef(location.key);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    const remember = () => positions.set(key.current, window.scrollY);
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, []);

  const first = useRef(true);
  useLayoutEffect(() => {
    const samePage = key.current !== location.key && !first.current;
    first.current = false;
    key.current = location.key;
    const saved = type === 'POP' ? positions.get(location.key) : undefined;
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id && saved === undefined) {
      // Newer browsers return a promise here, which must not become the cleanup.
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }

    // Lower sections may still be loading: keep trying for a moment, and stop
    // as soon as the visitor scrolls on their own.
    let stopped = false;
    let tries = 0;
    let settled = 0;
    const stop = () => { stopped = true; };
    const attempt = () => {
      if (stopped) return;
      const element = id && saved === undefined ? document.getElementById(id) : null;
      if (element) {
        const instant = tries > 0 || !samePage;
        element.scrollIntoView({ behavior: instant ? 'instant' : 'auto', block: 'start' });
        settled += 1;
        // Once more after late images and fonts, unless it is a smooth glide.
        if (instant && settled < 2) setTimeout(attempt, 350);
        return;
      }
      if (saved !== undefined && document.documentElement.scrollHeight >= saved + window.innerHeight) {
        window.scrollTo({ top: saved, behavior: 'instant' });
        return;
      }
      if ((tries += 1) < 80) setTimeout(attempt, 50);
    };
    attempt();
    for (const name of ['wheel', 'touchstart', 'keydown']) window.addEventListener(name, stop, { once: true, passive: true });
    return () => {
      stop();
      for (const name of ['wheel', 'touchstart', 'keydown']) window.removeEventListener(name, stop);
    };
  }, [location.key, location.hash, type]);
}

const RouteProgress = () => {
  const { text } = useSite().settings;
  const navigation = useNavigation();
  return navigation.state === 'idle' ? null : <div className="progress" role="progressbar" aria-label={text.loading} />;
};

const Logo = () => {
  const { settings: { brand, text }, pages } = useSite();
  const { pathname } = useLocation();
  const page = pages.find((item) => (pathname === '/' ? item.slug === 'home' : `/${item.slug}` === pathname));
  const { background, textTone } = page?.sections[0]?.data ?? {};
  const light = textTone === 'light' || (textTone !== 'dark' && ['dark', 'glow'].includes(background));
  return (
    <Link to="/" className={`site-logo ${light ? 'light' : ''}`} aria-label={`${brand.logoText || brand.siteName}, ${text.homeLink}`}>
      {brand.logoImage.url ? <Picture image={brand.logoImage} sizes="180px" alt="" priority /> : brand.logoText}
    </Link>
  );
};

const Shell = () => {
  const { settings } = useSite();
  const { pathname } = useLocation();
  const motion = useMotionLevel(settings.theme.motion);
  const position = useNavPosition();
  const [contactOpen, setContactOpen] = useState(false);
  const [replays, setReplays] = useState(0);
  const ui = useMemo(() => ({ openContact: () => setContactOpen(true) }), []);
  const style = useMemo(() => themeVariables(settings), [settings]);
  useRouteScroll();

  // The admin panel's preview asks for the parts that are not always on screen.
  useEffect(() => {
    if (!isPreview() || !isFramed()) return;
    return onPreviewMessage(({ type, id }) => {
      if (type !== 'focus') return;
      if (id === 'contact') setContactOpen(true);
      if (id === 'loader') setReplays((count) => count + 1);
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = settings.brand.language || 'en';
    root.dataset.nav = position;
    root.dataset.smooth = motion === 'off' ? 'off' : 'on';
    root.style.setProperty('--scroll-edge', `${settings.navigation.edge}px`);
    root.style.background = settings.theme.page;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', settings.theme.page || '#f5f3ea');
    if (settings.brand.favicon.url) {
      const icon = document.querySelector('link[rel="icon"]');
      icon.removeAttribute('type');
      icon.href = settings.brand.favicon.url;
    }
  }, [settings, position, motion]);

  return (
    <MotionContext value={motion}>
      <UiContext value={ui}>
        <div className="site" data-motion={motion} data-nav={position} data-nav-labels={settings.navigation.labels} style={style}>
          <a className="skip-link" href="#content" onClick={(event) => { event.preventDefault(); document.getElementById('content').focus(); }}>{settings.text.skipLink}</a>
          <header><Logo /></header>
          <FloatingNav position={position} />
          <main id="content" tabIndex={-1}><Outlet /></main>
          <Footer />
          <QuickContact />
          <ContactWindow open={contactOpen} onClose={() => setContactOpen(false)} />
          <RouteProgress />
          <Cursor />
          {pathname === '/' && <Loader key={replays} replay={replays > 0} />}
          {isPreview() && !isFramed() && settings.text.previewNote && <p className="preview-note">{settings.text.previewNote}</p>}
        </div>
      </UiContext>
    </MotionContext>
  );
};

/** Loads the site's content once, then shows the shell shared by every public page. */
const PublicLayout = () => {
  const { data, error } = useSiteResource();
  const site = usePreviewPatch(data);
  if (error && !site) throw error;
  if (!site) return <div className="site page-skeleton bg-paper" aria-busy="true" />;
  return <SiteContext value={site}><Shell /></SiteContext>;
};

export default PublicLayout;
