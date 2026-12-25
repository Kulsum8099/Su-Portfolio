import { lazy, Suspense } from 'react';
import { Navigate, useParams } from 'react-router';
import { useSite } from '../lib/siteStore';
import { usePageMeta } from '../lib/usePageMeta';
import Hero from '../sections/Hero';
import { PlaceContext } from '../sections/place';
import { loadSections } from '../sections/load';
import NotFound from './NotFound';

// Everything except the hero, so the first screen never waits for the rest.
const Sections = lazy(loadSections);

const Place = ({ index, children }) => <PlaceContext value={{ index }}>{children}</PlaceContext>;

/** Any page made in the page builder: home, projects, services and custom pages. */
const SitePage = ({ slug }) => {
  const params = useParams();
  const { pages } = useSite();
  const name = slug ?? params.slug?.toLowerCase();
  const page = pages.find((item) => item.slug === name);
  if (name === 'home' && !slug) return <Navigate to="/" replace />;
  if (!page) return <NotFound />;
  return <PageContent key={page.slug} page={page} />;
};

const PageContent = ({ page }) => {
  usePageMeta({ page });
  const [first, ...others] = page.sections;
  const heroFirst = first?.type === 'hero';
  const rest = heroFirst ? others : page.sections;
  const offset = heroFirst ? 1 : 0;
  return (
    <>
      {!first?.data.heading && <h1 className="sr-only">{page.title}</h1>}
      {heroFirst && <Place index={0}><Hero entry={first} /></Place>}
      {rest.length > 0 && (
        <Suspense fallback={<div className="page-skeleton rest-skeleton" />}>
          <Sections entries={rest} offset={offset} />
        </Suspense>
      )}
    </>
  );
};

export default SitePage;
