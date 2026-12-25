import { useId, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { PAGE_SEO_FIELDS } from '../../../shared/cms/collections';
import { MAX_SECTIONS } from '../../../shared/cms/entries';
import { SECTIONS } from '../../../shared/cms/sections';
import { normalizePageInput, validatePage } from '../../../shared/normalize';
import { adminApi } from '../api';
import { useToast } from '../context';
import EditorShell from '../editor/EditorShell';
import EntryList from '../editor/EntryList';
import { SectionPicker } from '../editor/pickers';
import { useEditor } from '../editor/useEditor';
import SchemaForm from '../fields/SchemaForm';
import { Field } from '../fields/shell';
import { resolve, useErrorCount, useReveal } from '../forms';
import ConfirmDialog from '../ui/ConfirmDialog';
import Tabs from '../ui/Tabs';
import { Notice, StatusBadge } from '../ui/basics';

const valuesOf = ({ title, slug, sections, seo }) => ({ title, slug, sections, seo });
const nameOf = (values) => (path) => {
  const [part, index] = path.split('.');
  if (part !== 'sections') return 'Page settings';
  return SECTIONS[values.sections[index]?.type]?.label ?? 'Sections';
};

const PageForm = ({ form, doc, openId, onOpen, onFocus, tab, setTab }) => {
  const id = useId();
  const sectionErrors = useErrorCount('sections');
  const settingErrors = useErrorCount('') - sectionErrors;
  useReveal('', (path) => setTab(path.startsWith('sections') ? 'sections' : 'settings'));
  const { values, setField } = form;
  return (
    <div>
      <Tabs id={id} label="Page" value={tab} onChange={setTab} tabs={[{ value: 'sections', label: 'Sections', errors: sectionErrors }, { value: 'settings', label: 'Page settings', errors: settingErrors }]} />
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${tab}`} className="pt-4">
        {tab === 'sections' ? (
          <EntryList
            entries={values.sections}
            registry={SECTIONS}
            path="sections"
            noun="section"
            max={MAX_SECTIONS}
            onChange={(update) => setField('sections', update)}
            openId={openId}
            onOpen={onOpen}
            onFocus={onFocus}
            Picker={SectionPicker}
            withAnchor
            empty={{ title: 'This page is empty', text: 'Add a section to start, for example a page heading or a text block.' }}
          />
        ) : (
          <div className="grid gap-5">
            <section className="panel grid gap-5 p-4 sm:p-5" aria-label="Name and address">
              <Field path="title" def={{ label: 'Page name', required: true }} onChange={(value) => setField('title', value)}>
                {({ props, change }) => <input {...props} className="input" value={values.title} onChange={(event) => change(event.target.value)} />}
              </Field>
              <Field
                path="slug"
                def={{ label: 'Address', hint: doc.system ? 'The site needs this page at this address.' : 'Changing it breaks links that point to the old address.' }}
                onChange={(value) => setField('slug', value)}
              >
                {({ props, change }) => <input {...props} className="input" value={values.slug === 'home' ? '/' : values.slug} disabled={doc.system} onChange={(event) => change(event.target.value)} />}
              </Field>
            </section>
            <section className="panel p-4 sm:p-5" aria-label="Search and sharing">
              <h2>Search and sharing</h2>
              <p className="mt-0.5 mb-4 text-soft">Empty fields use the details from <em>Search and sharing</em> in the menu.</p>
              <div className="grid gap-5">
                <SchemaForm fields={PAGE_SEO_FIELDS} values={values.seo} path="seo" onChange={(name, value) => setField(`seo.${name}`, (current) => resolve(value, current))} />
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};

const PageEditor = ({ id }) => {
  const navigate = useNavigate();
  const notify = useToast();
  const [openId, setOpenId] = useState(null);
  const [tab, setTab] = useState('sections');
  const [focus, setFocus] = useState(null);
  const [asking, setAsking] = useState(null);
  const editor = useEditor({
    load: async () => {
      const page = await adminApi.page(id);
      return { doc: page, values: valuesOf(page) };
    },
    clean: normalizePageInput,
    validate: validatePage,
    save: async (values, { revision, action }) => {
      const page = await adminApi.savePage(id, { ...values, action, revision });
      return { doc: page, values: valuesOf(page), message: action === 'draft' ? 'Draft saved. Visitors still see the published page.' : 'Published. Visitors see it now.' };
    },
  });
  const { doc, form } = editor;
  const slug = doc?.slug;
  const patch = useMemo(() => (form.values && slug ? { page: { ...form.values, slug } } : {}), [form.values, slug]);

  const act = async (request, done) => {
    try {
      done(await request());
    } catch (error) {
      notify(error.message, { tone: 'error' });
    }
  };
  const askable = {
    discard: {
      title: 'Discard the draft?',
      text: 'The form goes back to the published page. Everything saved since then is lost.',
      label: 'Discard draft',
      run: () => act(() => adminApi.discardDraft(id), (page) => {
        editor.replace(page, valuesOf(page));
        editor.errors.setErrors({});
        notify('Draft discarded. This is the published page.');
      }),
    },
    delete: {
      title: `Delete “${doc?.title}”?`,
      text: 'The page and its sections are removed for good. Links to it will show “page not found”.',
      label: 'Delete page',
      run: () => act(() => adminApi.deletePage(id), () => {
        editor.guard.allowLeaving();
        notify(`“${doc.title}” was deleted.`);
        navigate('/admin/pages');
      }),
    },
  };
  const question = askable[asking];
  const path = slug === 'home' ? '/' : `/${slug}`;
  const isPublic = doc?.status === 'published';

  return (
    <EditorShell
      editor={editor}
      title={form.values?.title || 'Page'}
      back={{ to: '/admin/pages', label: 'Pages' }}
      badge={doc && (
        <>
          {doc.hasDraft && <StatusBadge tone="draft">Draft not published</StatusBadge>}
          {isPublic ? <StatusBadge tone="live">Public</StatusBadge> : <StatusBadge tone="hidden">Not published</StatusBadge>}
        </>
      )}
      saveLabel="Save and publish"
      draft
      nameOf={form.values && nameOf(form.values)}
      preview={doc && {
        path,
        patch,
        focus,
        onSelect: (selected) => {
          if (!form.values.sections.some((section) => section.id === selected)) return;
          setTab('sections');
          setOpenId(selected);
          setTimeout(() => document.querySelector(`[data-key="${CSS.escape(selected)}"]`)?.scrollIntoView({ block: 'start' }), 60);
        },
      }}
      versions={doc && { kind: 'page', id, apply: (data) => form.setValues(doc.system ? { ...valuesOf(data), slug: doc.slug } : valuesOf(data)) }}
      actions={doc && [
        doc.hasDraft && { label: 'Discard draft', icon: 'close', onSelect: () => setAsking('discard') },
        isPublic && { label: 'Open public page', icon: 'external-link', href: doc.liveSlug === 'home' ? '/' : `/${doc.liveSlug}` },
        !doc.system && { label: 'Delete page', icon: 'close', danger: true, onSelect: () => setAsking('delete') },
      ].filter(Boolean)}
      aside={
        <ConfirmDialog
          open={Boolean(question)}
          title={question?.title}
          confirmLabel={question?.label}
          danger
          onCancel={() => setAsking(null)}
          onConfirm={() => {
            setAsking(null);
            question.run();
          }}
        >
          {question?.text}
        </ConfirmDialog>
      }
    >
      {doc?.hasDraft && <Notice tone="yellow" icon="file-text">You are editing a saved draft. Visitors see the last published version until you choose “Save and publish”.</Notice>}
      {doc && <PageForm form={form} doc={doc} openId={openId} onOpen={setOpenId} onFocus={(target) => setFocus({ id: target })} tab={tab} setTab={setTab} />}
    </EditorShell>
  );
};

const PageEditorPage = () => {
  const { id } = useParams();
  return <PageEditor key={id} id={id} />;
};

export default PageEditorPage;
