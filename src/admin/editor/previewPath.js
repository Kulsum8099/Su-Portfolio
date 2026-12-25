/** The public page that shows a kind of content (services, profile…), and where on it. */
export function placeShowing(site, source, sectionsByType) {
  for (const page of site.pages) {
    const section = page.sections.find((item) => sectionsByType[item.type]?.source === source);
    if (section) return { path: page.slug === 'home' ? '/' : `/${page.slug}`, section: section.id };
  }
  return { path: '/', section: null };
}
