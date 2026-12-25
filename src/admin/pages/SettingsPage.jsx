import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { normalizeValues, validateValues } from '../../../shared/cms/fields';
import { pageMeta } from '../../../shared/cms/meta';
import { SETTINGS } from '../../../shared/cms/settings';
import { imageAt } from '../../lib/images';
import { adminApi } from '../api';
import EditorShell from '../editor/EditorShell';
import SectionedForm from '../editor/SectionedForm';
import { useEditor } from '../editor/useEditor';
import { EmptyState, SearchInput } from '../ui/basics';
import AdminNotFound from './AdminNotFound';

const SCREENS = {
  brand: { about: 'The name, logo and browser tab icon of the site.', preview: '/' },
  theme: { about: 'Fonts, colours, corners and motion for the whole site.', preview: '/' },
  navigation: { about: 'The floating menu: its place, look and links.', preview: '/', focus: 'navigation' },
  footer: { about: 'The closing area at the bottom of every page.', preview: '/', focus: 'footer' },
  contact: { about: 'The popup visitors use to write to you. Messages arrive under Messages.', preview: '/', focus: 'contact' },
  extras: { about: 'Small touches around the pages.', preview: '/', focus: 'loader' },
  seo: { about: 'How the site looks in search results and when someone shares a link.' },
  text: { about: 'Small texts used across the site: buttons, labels, messages and error pages.' },
};

const SharePreview = ({ values, site }) => {
  const meta = pageMeta({ settings: { ...site.settings, seo: values } }, { page: { slug: 'home' }, origin: window.location.origin });
  const host = window.location.host;
  return (
    <section className="panel p-4 sm:p-5" aria-label="Preview">
      <h2>In search results</h2>
      <div className="mt-2 rounded-xl border border-line p-4">
        <p className="text-sm text-soft">{host}</p>
        <p className="line-clamp-1 text-lg text-accent">{meta.title || 'Add a title'}</p>
        <p className="line-clamp-2 text-soft">{meta.description || 'Add a description.'}</p>
      </div>
      {meta.noIndex && <p className="mt-2 text-sm font-semibold text-danger">Search engines are asked not to list the site.</p>}
      <h2 className="mt-5">When a link is shared</h2>
      <div className="mt-2 max-w-md overflow-hidden rounded-xl border border-line">
        {values.shareImage.url ? (
          <img src={imageAt(values.shareImage, 800)} alt="" className="aspect-[1200/630] w-full object-cover" style={{ objectPosition: values.shareImage.focus }} />
        ) : (
          <p className="grid aspect-[1200/630] place-items-center bg-canvas-deep text-soft">No image chosen</p>
        )}
        <div className="bg-canvas p-3">
          <p className="text-sm text-soft">{host}</p>
          <p className="line-clamp-2 font-semibold">{meta.title}</p>
          <p className="line-clamp-2 text-sm text-soft">{meta.description}</p>
        </div>
      </div>
    </section>
  );
};

const SettingsEditor = ({ group }) => {
  const { label, fields } = SETTINGS[group];
  const { about, preview, focus } = SCREENS[group];
  const [query, setQuery] = useState('');
  const editor = useEditor({
    load: async () => {
      const [{ data, revision }, site] = await Promise.all([adminApi.settings(group), group === 'seo' ? adminApi.site() : null]);
      return { doc: { revision, site }, values: data };
    },
    clean: (values) => normalizeValues(fields, values),
    validate: (values) => validateValues(fields, values),
    save: async (data, { doc, revision }) => {
      const saved = await adminApi.saveSettings(group, { data, revision });
      return { doc: { ...doc, revision: saved.revision }, values: saved.data, message: 'Saved. Visitors see it now.' };
    },
  });
  const { doc, form, errors } = editor;
  const patch = useMemo(() => (form.values ? { settings: { [group]: form.values } } : {}), [form.values, group]);
  const target = useMemo(() => (focus ? { id: focus } : null), [focus]);
  const needle = query.trim().toLowerCase();
  // A field with a problem always stays on screen, whatever was searched.
  const filter = needle
    ? (name, def) => `${def.label} ${def.section} ${form.values[name]}`.toLowerCase().includes(needle) || Boolean(errors.errors[name])
    : undefined;

  return (
    <EditorShell
      editor={editor}
      title={label}
      description={about}
      nameOf={(path) => fields[path.split('.')[0]]?.label}
      preview={preview && doc ? { path: preview, patch, focus: target } : null}
      versions={doc && { kind: 'setting', id: group, apply: form.setValues }}
    >
      {group === 'text' && <SearchInput value={query} onChange={setQuery} label="Search texts" />}
      {form.values && <SectionedForm fields={fields} form={form} filter={filter} />}
      {filter && form.values && !Object.entries(fields).some(([name, def]) => filter(name, def)) && <EmptyState icon="search" title="Nothing matches">Try a word from the site, or the name of a button.</EmptyState>}
      {group === 'seo' && doc && <SharePreview values={form.values} site={doc.site} />}
    </EditorShell>
  );
};

const SettingsPage = () => {
  const { group } = useParams();
  return Object.hasOwn(SETTINGS, group) ? <SettingsEditor key={group} group={group} /> : <AdminNotFound />;
};

export default SettingsPage;
