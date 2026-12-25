// The list of sections on a page, or of blocks in a case study.
import { use, useId, useState } from 'react';
import { Link } from 'react-router';
import { createId } from '../../../shared/cms/entries';
import { plainText } from '../../../shared/cms/richtext';
import Icon from '../../components/Icon';
import { useToast } from '../context';
import SchemaForm from '../fields/SchemaForm';
import { Field } from '../fields/shell';
import { FormContext, resolve, useErrorCount, useReveal } from '../forms';
import Menu from '../ui/Menu';
import Sortable from '../ui/Sortable';
import Tabs from '../ui/Tabs';
import { EmptyState } from '../ui/basics';
import { moveItem, plural } from '../ui/format';

const SOURCES = {
  services: { to: '/admin/content/services', label: 'Services' },
  testimonials: { to: '/admin/content/testimonials', label: 'Testimonials' },
  faqs: { to: '/admin/content/faqs', label: 'FAQs' },
  projects: { to: '/admin/projects', label: 'Projects' },
  profile: { to: '/admin/profile', label: 'Profile' },
  contact: { to: '/admin/settings/contact', label: 'Contact form' },
};

/** A few words that tell two entries of the same type apart. */
function summaryOf(data) {
  for (const key of ['heading', 'title', 'statement', 'quote', 'label', 'text', 'body', 'words', 'phrases', 'items', 'root', 'caption']) {
    const value = Array.isArray(data[key]) ? data[key].filter((item) => typeof item === 'string').join(', ') : data[key];
    const text = typeof value === 'string' ? plainText(value) : '';
    if (text) return text;
  }
  return '';
}

const VariantPicker = ({ entry, variants, onChange }) => (
  <fieldset className="min-w-0">
    <legend className="mb-1.5 font-semibold">Layout</legend>
    <div className="grid gap-1.5 sm:grid-cols-2">
      {Object.entries(variants).map(([key, label]) => (
        <label key={key} className="relative">
          <input type="radio" name={`${entry.id}-variant`} className="peer absolute inset-0 size-full cursor-pointer opacity-0" checked={entry.variant === key} onChange={() => onChange(key)} />
          <span className="flex min-h-11 items-center rounded-xl border border-line px-3 py-2 font-medium peer-checked:border-ink peer-checked:bg-blue peer-focus-visible:outline-2 peer-focus-visible:outline-accent">{label}</span>
        </label>
      ))}
    </div>
  </fieldset>
);

const isDesign = (name, def) => def.tab === 'design';
const isContent = (name, def) => def.tab !== 'design';

const EntryBody = ({ entry, definition, path, onEntry, withAnchor }) => {
  const id = useId();
  const [tab, setTab] = useState('content');
  const { errors } = use(FormContext);
  const { fields, variants, source } = definition;
  const designNames = Object.entries(fields).filter(([, def]) => def.tab === 'design').map(([name]) => name);
  const hasDesign = withAnchor || designNames.length > 0;
  const inDesign = (key) => key === `${path}.anchor` || designNames.some((name) => key.startsWith(`${path}.data.${name}`));
  useReveal(path, (key) => setTab(inDesign(key) ? 'design' : 'content'));

  const all = Object.keys(errors).filter((key) => key.startsWith(`${path}.`));
  const design = all.filter(inDesign).length;
  const linked = SOURCES[source];
  return (
    <div className="border-t border-line p-3 sm:p-4">
      {hasDesign && (
        <Tabs
          id={id}
          label={`${definition.label} settings`}
          value={tab}
          onChange={setTab}
          tabs={[{ value: 'content', label: 'Content', errors: all.length - design }, { value: 'design', label: 'Design', errors: design }]}
        />
      )}
      <div id={`${id}-panel`} role={hasDesign ? 'tabpanel' : undefined} aria-labelledby={hasDesign ? `${id}-tab-${tab}` : undefined} className={`grid gap-5 ${hasDesign ? 'pt-4' : ''}`}>
        {tab === 'content' && (
          <>
            {variants && <VariantPicker entry={entry} variants={variants} onChange={(variant) => onEntry((current) => ({ ...current, variant }))} />}
            {linked && (
              <p className="flex items-center gap-2 rounded-xl bg-canvas px-3 py-2">
                <Icon name="link" /> <span>What appears in here is edited in <Link className="link" to={linked.to}>{linked.label}</Link>.</span>
              </p>
            )}
          </>
        )}
        <SchemaForm
          fields={fields}
          values={entry.data}
          path={`${path}.data`}
          variant={entry.variant}
          filter={tab === 'design' ? isDesign : isContent}
          onChange={(name, value) => onEntry((current) => ({ ...current, data: { ...current.data, [name]: resolve(value, current.data[name]) } }))}
        />
        {tab === 'design' && withAnchor && (
          <Field
            path={`${path}.anchor`}
            def={{ label: 'Link name', hint: 'Lets menus and buttons jump to this section, for example “about” for /#about. Leave empty if nothing links here.' }}
            onChange={(anchor) => onEntry((current) => ({ ...current, anchor }))}
          >
            {({ props, change }) => <input {...props} className="input" value={entry.anchor} onChange={(event) => change(event.target.value)} />}
          </Field>
        )}
      </div>
    </div>
  );
};

const EntryCard = ({ entry, index, count, definition, path, noun, handle, open, onOpen, onEntry, onMove, onDuplicate, onRemove, onAddBelow, withAnchor }) => {
  const errors = useErrorCount(path);
  useReveal(path, () => onOpen(true));
  const summary = summaryOf(entry.data);
  const name = definition?.label ?? 'Unknown';
  return (
    <article data-path={path} data-entry={entry.type} aria-label={`${name}${summary ? `: ${summary}` : ''}`} className={`panel scroll-mt-24 ${errors ? 'border-danger' : open ? 'border-field' : ''}`}>
      <div className="flex items-center gap-0.5 p-1.5">
        {handle}
        <button type="button" className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-lg px-1.5 text-left hover:bg-canvas" aria-expanded={open} onClick={() => onOpen(!open)}>
          <span className={`hidden size-9 shrink-0 place-items-center rounded-lg sm:grid ${entry.visible ? 'bg-blue' : 'bg-canvas-deep'}`}>
            <Icon name={definition?.icon ?? 'help'} />
          </span>
          <span className={`min-w-0 flex-1 ${entry.visible ? '' : 'text-mute'}`}>
            <span className="block font-semibold">{name}</span>
            {summary && <span className="block truncate text-sm text-soft">{summary}</span>}
          </span>
          {!entry.visible && <span className="badge">Hidden</span>}
          {errors > 0 && <span className="badge bg-pink">{plural(errors, 'problem')}</span>}
          <Icon name="chevron-right" className={`transition-transform ${open ? 'rotate-90' : ''}`} />
        </button>
        <Menu
          label={`Actions for ${name}`}
          items={[
            { label: 'Move up', icon: 'arrow-down', iconClass: 'rotate-180', disabled: index === 0, onSelect: () => onMove(index, index - 1) },
            { label: 'Move down', icon: 'arrow-down', disabled: index === count - 1, onSelect: () => onMove(index, index + 1) },
            { label: entry.visible ? 'Hide' : 'Show', icon: 'eye', onSelect: () => onEntry((current) => ({ ...current, visible: !current.visible })) },
            { label: 'Duplicate', icon: 'copy', onSelect: onDuplicate },
            { label: `Add ${noun} below`, icon: 'plus', onSelect: onAddBelow },
            { label: 'Delete', icon: 'close', danger: true, onSelect: onRemove },
          ]}
        />
      </div>
      {open && definition && <EntryBody entry={entry} definition={definition} path={path} onEntry={onEntry} withAnchor={withAnchor} />}
    </article>
  );
};

/**
 * @param Picker window that offers new entries: { open, onClose, onPick(entries) }
 * @param onFocus tells the preview which entry is being edited
 */
const EntryList = ({ entries, registry, path, noun, max, onChange, openId, onOpen, onFocus, Picker, empty, withAnchor = false }) => {
  const notify = useToast();
  const { clearErrors } = use(FormContext);
  const [addAt, setAddAt] = useState(null);
  const change = (update) => {
    clearErrors(path); // positions shift, so messages would point at the wrong entry
    onChange(update);
  };
  const open = (id) => {
    onOpen(id);
    if (id) onFocus?.(id);
  };
  const insert = (at, added) => {
    change((list) => [...list.slice(0, at), ...added, ...list.slice(at)]);
    open(added[0].id);
    setTimeout(() => document.querySelector(`[data-key="${added[0].id}"]`)?.scrollIntoView({ block: 'start' }), 50);
  };
  const remove = (entry, index) => {
    change((list) => list.filter((item) => item.id !== entry.id));
    notify(`Deleted “${registry[entry.type]?.label ?? noun}”.`, {
      tone: 'info',
      action: { label: 'Undo', onClick: () => change((list) => [...list.slice(0, index), entry, ...list.slice(index)]) },
    });
  };
  const move = (from, to) => change((list) => moveItem(list, from, to));
  const full = entries.length >= max;

  return (
    <div>
      {entries.length === 0 ? (
        <EmptyState icon="layers" title={empty.title} action={<button type="button" className="btn btn-primary" onClick={() => setAddAt(0)}>Add {noun}</button>}>{empty.text}</EmptyState>
      ) : (
        <>
          <Sortable items={entries} getKey={(entry) => entry.id} itemLabel={(entry) => registry[entry.type]?.label ?? noun} onMove={move} className="grid gap-2">
            {(entry, index, handle) => (
              <EntryCard
                entry={entry}
                index={index}
                count={entries.length}
                definition={registry[entry.type]}
                path={`${path}.${index}`}
                noun={noun}
                handle={handle}
                open={openId === entry.id}
                onOpen={(isOpen) => open(isOpen ? entry.id : null)}
                onEntry={(update) => onChange((list) => list.map((item) => (item.id === entry.id ? update(item) : item)))}
                onMove={move}
                onDuplicate={() => insert(index + 1, [{ ...structuredClone(entry), id: createId(noun[0]), ...(withAnchor ? { anchor: '' } : {}) }])}
                onRemove={() => remove(entry, index)}
                onAddBelow={() => setAddAt(index + 1)}
                withAnchor={withAnchor}
              />
            )}
          </Sortable>
          <button type="button" className="btn btn-secondary mt-3 w-full border-dashed" onClick={() => setAddAt(entries.length)} disabled={full}>
            <Icon name="plus" /> {full ? `${max} ${noun}s at most` : `Add ${noun}`}
          </button>
        </>
      )}
      <Picker
        open={addAt !== null}
        onClose={() => setAddAt(null)}
        onPick={(added) => {
          insert(addAt, added);
          setAddAt(null);
        }}
      />
    </div>
  );
};

export default EntryList;
