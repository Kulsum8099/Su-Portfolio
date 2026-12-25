import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { COLLECTIONS } from '../../../shared/cms/collections';
import { emptyValues, normalizeValues, validateValues } from '../../../shared/cms/fields';
import { plainText } from '../../../shared/cms/richtext';
import { SECTIONS } from '../../../shared/cms/sections';
import { adminApi } from '../api';
import { useToast } from '../context';
import EditorShell from '../editor/EditorShell';
import { placeShowing } from '../editor/previewPath';
import { useEditor } from '../editor/useEditor';
import SchemaForm from '../fields/SchemaForm';
import { resolve } from '../forms';
import ConfirmDialog from '../ui/ConfirmDialog';
import { StatusBadge, Switch } from '../ui/basics';
import AdminNotFound from './AdminNotFound';

const valuesOf = (entry) => ({ ...entry.data, visible: entry.visible });

const EntryEditor = ({ name, id }) => {
  const { label, singular, titleField, fields } = COLLECTIONS[name];
  const navigate = useNavigate();
  const notify = useToast();
  const isNew = id === 'new';
  const [deleting, setDeleting] = useState(false);
  const editor = useEditor({
    load: async () => {
      const [entries, site] = await Promise.all([adminApi.entries(name), adminApi.site()]);
      const entry = isNew ? { data: emptyValues(fields), visible: true } : entries.find((item) => item.id === id);
      if (!entry) throw new Error('This entry no longer exists. It may have been deleted.');
      return { doc: { ...entry, entries, place: placeShowing(site, name, SECTIONS) }, values: valuesOf(entry) };
    },
    clean: ({ visible, ...data }) => ({ ...normalizeValues(fields, data), visible }),
    validate: (values) => validateValues(fields, values),
    save: async ({ visible, ...data }, { doc, revision }) => {
      const entry = isNew ? await adminApi.createEntry(name, { data, visible }) : await adminApi.saveEntry(name, id, { data, visible, revision });
      if (isNew) {
        editor.guard.allowLeaving();
        navigate(`/admin/content/${name}/${entry.id}`, { replace: true });
      }
      return { doc: { ...doc, ...entry }, values: valuesOf(entry), message: visible ? 'Saved. Visitors see it now.' : 'Saved, and hidden from visitors.' };
    },
  });
  const { doc, form } = editor;
  const { values } = form;
  const entries = doc?.entries;
  const patch = useMemo(() => {
    if (!values || !entries) return {};
    const { visible, ...data } = values;
    const edited = { id, data, visible };
    return { collections: { [name]: isNew ? [...entries, edited] : entries.map((entry) => (entry.id === id ? edited : entry)) } };
  }, [values, entries, id, isNew, name]);
  const section = doc?.place.section;
  const focus = useMemo(() => (section ? { id: section } : null), [section]);
  const title = values && plainText(values[titleField] ?? '');

  return (
    <EditorShell
      editor={editor}
      isNew={isNew}
      title={title || (isNew ? `New ${singular}` : `Untitled ${singular}`)}
      back={{ to: `/admin/content/${name}`, label }}
      badge={doc && (
        <>
          {values.sample && <StatusBadge tone="sample">Sample</StatusBadge>}
          {!doc.visible && <StatusBadge tone="hidden">Hidden</StatusBadge>}
        </>
      )}
      preview={doc && { path: doc.place.path, patch, focus }}
      versions={doc && !isNew ? { kind: name, id, apply: (data) => form.setValues((current) => ({ ...data, visible: current.visible })) } : null}
      actions={isNew ? [] : [{ label: `Delete ${singular}`, icon: 'close', danger: true, onSelect: () => setDeleting(true) }]}
      aside={
        <ConfirmDialog
          open={deleting}
          title={`Delete this ${singular}?`}
          confirmLabel={`Delete ${singular}`}
          danger
          onCancel={() => setDeleting(false)}
          onConfirm={async () => {
            setDeleting(false);
            try {
              await adminApi.deleteEntry(name, id);
              editor.guard.allowLeaving();
              notify('Deleted.');
              navigate(`/admin/content/${name}`);
            } catch (error) {
              notify(error.message, { tone: 'error' });
            }
          }}
        >
          It is removed for good. To take it off the site for now, hide it instead.
        </ConfirmDialog>
      }
    >
      {values && (
        <section className="panel grid gap-5 p-4 sm:p-5" aria-label={label}>
          <Switch id="visible" label="Show on the site" checked={values.visible} onChange={(visible) => form.setField('visible', visible)} />
          <SchemaForm fields={fields} values={values} onChange={(field, value) => form.setField(field, (current) => resolve(value, current))} />
        </section>
      )}
    </EditorShell>
  );
};

const EntryEditorPage = () => {
  const { name, id } = useParams();
  return Object.hasOwn(COLLECTIONS, name) ? <EntryEditor key={`${name}-${id}`} name={name} id={id} /> : <AdminNotFound />;
};

export default EntryEditorPage;
