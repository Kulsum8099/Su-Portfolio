import { useState } from 'react';
import { SECTIONS } from '../../../shared/cms/sections';
import { CONTACT_LINK, RESUME_LINK } from '../../../shared/cms/links';
import { plainText } from '../../../shared/cms/richtext';
import Icon from '../../components/Icon';
import { useResource } from '../../lib/resource';
import { adminApi } from '../api';
import { moveItem } from '../ui/format';
import { ErrorState, Loading, SearchInput } from '../ui/basics';
import Dialog from '../ui/Dialog';
import Sortable from '../ui/Sortable';
import { fieldId } from '../forms';
import { Field, FieldGroup } from './shell';

const useAdminSite = () => useResource('admin:site', adminApi.site, { maxAgeMs: 60_000 });

function destinations(site) {
  const { email, phone, resume } = site.profile;
  const pageHref = (page) => (page.slug === 'home' ? '/' : `/${page.slug}`);
  return [
    { group: 'Actions', label: 'Open the contact window', href: CONTACT_LINK, icon: 'message' },
    { group: 'Actions', label: resume ? 'Download the résumé' : 'Download the résumé (none uploaded yet)', href: RESUME_LINK, icon: 'download' },
    ...(email ? [{ group: 'Actions', label: `Write to ${email}`, href: `mailto:${email}`, icon: 'mail' }] : []),
    ...(phone ? [{ group: 'Actions', label: `Call ${phone}`, href: `tel:${phone.replace(/[^\d+]/g, '')}`, icon: 'phone' }] : []),
    ...site.pages.map((page) => ({ group: 'Pages', label: page.title, href: pageHref(page), icon: 'layout' })),
    ...site.pages.flatMap((page) =>
      page.sections.filter((section) => section.anchor).map((section) => ({
        group: `Sections of ${page.title}`,
        label: plainText(section.data.heading || section.data.statement || '') || SECTIONS[section.type].label,
        href: `${pageHref(page)}#${section.anchor}`,
        icon: SECTIONS[section.type].icon,
      })),
    ),
    ...site.projects.map((project) => ({ group: 'Projects', label: project.title, href: `/projects/${project.slug}`, icon: 'folder' })),
  ];
}

const Destinations = ({ value, onPick }) => {
  const { data, error, isLoading, reload } = useAdminSite();
  const [query, setQuery] = useState('');
  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const needle = query.trim().toLowerCase();
  const groups = Map.groupBy(destinations(data).filter((item) => `${item.label} ${item.href}`.toLowerCase().includes(needle)), (item) => item.group);
  return (
    <>
      <SearchInput value={query} onChange={setQuery} label="Search pages, sections and projects" />
      {groups.size === 0 && <p className="py-8 text-center text-soft">Nothing matches “{query}”.</p>}
      {[...groups].map(([group, items]) => (
        <section key={group} className="mt-5">
          <h3>{group}</h3>
          <ul className="mt-1.5 grid gap-1">
            {items.map((item) => (
              <li key={item.href}>
                <button type="button" onClick={() => onPick(item.href)} aria-pressed={value === item.href} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-canvas aria-pressed:bg-blue">
                  <Icon name={item.icon} />
                  <span className="min-w-0 flex-1">{item.label}</span>
                  {!item.href.includes(':') && <span className="max-w-[45%] truncate text-sm text-mute">{item.href}</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
};

export const LinkField = ({ def, path, value, onChange }) => {
  const [open, setOpen] = useState(false);
  const { data } = useAdminSite();
  const target = value && data ? destinations(data).find((item) => item.href === value) : null;
  return (
    <Field path={path} def={def} onChange={onChange}>
      {({ props, change }) => (
        <>
          <div className="flex gap-2">
            <input {...props} type="text" inputMode="url" className="input" placeholder="https://…" value={value} onChange={(event) => change(event.target.value.trim())} />
            <button type="button" className="btn btn-secondary shrink-0" onClick={() => setOpen(true)} aria-label={`Choose where “${def.label}” leads`}>Choose</button>
          </div>
          {target && <p className="mt-1 text-sm text-success">{target.group === 'Actions' ? target.label : `${target.group}: ${target.label}`}</p>}
          <Dialog open={open} onClose={() => setOpen(false)} title="Where should it lead?" description="For another website, paste its full address in the field instead.">
            <Destinations
              value={value}
              onPick={(href) => {
                change(href);
                setOpen(false);
              }}
            />
          </Dialog>
        </>
      )}
    </Field>
  );
};

const useProjects = () => useResource('admin:projects', adminApi.projects, { maxAgeMs: 60_000 });
const nameOf = (project) => `${project.title}${project.status === 'published' ? '' : ' (not published)'}`;

export const ProjectField = ({ def, path, value, onChange }) => {
  const { data = [] } = useProjects();
  return (
    <Field path={path} def={def} onChange={onChange}>
      {({ props, change }) => (
        <select {...props} className="input" value={value} onChange={(event) => change(event.target.value)}>
          <option value="">Automatic</option>
          {data.map((project) => <option key={project.id} value={project.id}>{nameOf(project)}</option>)}
          {value && !data.some((project) => project.id === value) && <option value={value}>A project that was deleted</option>}
        </select>
      )}
    </Field>
  );
};

export const ProjectsField = ({ def, path, value, onChange }) => {
  const { data = [] } = useProjects();
  const titleOf = (id) => {
    const project = data.find((item) => item.id === id);
    return project ? nameOf(project) : 'A project that was deleted';
  };
  const left = data.filter((project) => !value.includes(project.id));
  return (
    <FieldGroup path={path} def={def}>
      {value.length > 0 && (
        <Sortable items={value} getKey={(id) => id} itemLabel={titleOf} onMove={(from, to) => onChange((list) => moveItem(list, from, to))} className="mb-2 grid gap-1.5">
          {(id, index, handle) => (
            <div className="flex items-center gap-1 rounded-xl bg-canvas pr-1">
              {handle}
              <span className="min-w-0 flex-1 truncate font-medium">{titleOf(id)}</span>
              <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => onChange((list) => list.filter((item) => item !== id))} aria-label={`Remove ${titleOf(id)}`}>
                <Icon name="close" />
              </button>
            </div>
          )}
        </Sortable>
      )}
      <select id={`${fieldId(path)}-add`} className="input" value="" disabled={!left.length} onChange={(event) => onChange((list) => [...list, event.target.value])} aria-label={`Add to ${def.label}`}>
        <option value="">{left.length ? 'Add a project…' : 'Every project is in the list'}</option>
        {left.map((project) => <option key={project.id} value={project.id}>{nameOf(project)}</option>)}
      </select>
    </FieldGroup>
  );
};
