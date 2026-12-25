import { useId, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { BLOCKS } from '../../../shared/cms/blocks';
import { PROJECT_FIELDS } from '../../../shared/cms/collections';
import { MAX_BLOCKS } from '../../../shared/cms/entries';
import { emptyValues } from '../../../shared/cms/fields';
import { slugify } from '../../../shared/content';
import { normalizeProjectInput, validateProject } from '../../../shared/normalize';
import { adminApi } from '../api';
import { useToast } from '../context';
import EditorShell from '../editor/EditorShell';
import EntryList from '../editor/EntryList';
import { BlockPicker } from '../editor/pickers';
import SectionedForm from '../editor/SectionedForm';
import { useEditor } from '../editor/useEditor';
import { useErrorCount, useReveal } from '../forms';
import ConfirmDialog from '../ui/ConfirmDialog';
import Tabs from '../ui/Tabs';
import { Notice, Segmented, StatusBadge, Switch } from '../ui/basics';

const valuesOf = (project) => ({
  ...Object.fromEntries(Object.keys(PROJECT_FIELDS).map((name) => [name, project[name]])),
  status: project.status,
  featured: project.featured,
  blocks: project.blocks,
});
const nameOf = (values) => (path) => {
  const [part, index] = path.split('.');
  return part === 'blocks' ? (BLOCKS[values.blocks[index]?.type]?.label ?? 'Case study') : PROJECT_FIELDS[part]?.section;
};

const ProjectForm = ({ form, tab, setTab, openId, onOpen, onFocus }) => {
  const id = useId();
  const blockErrors = useErrorCount('blocks');
  const detailErrors = useErrorCount('') - blockErrors;
  useReveal('', (path) => setTab(path.startsWith('blocks') ? 'blocks' : 'details'));
  const { values, setField } = form;
  return (
    <div>
      <Tabs id={id} label="Project" value={tab} onChange={setTab} tabs={[{ value: 'details', label: 'Details', errors: detailErrors }, { value: 'blocks', label: 'Case study', errors: blockErrors }]} />
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${tab}`} className="grid gap-5 pt-4">
        {tab === 'details' ? (
          <>
            <section className="panel grid gap-4 p-4 sm:p-5" aria-label="Visibility">
              <Segmented name="status" legend="Who can see it" value={values.status} onChange={(status) => setField('status', status)} options={[{ value: 'draft', label: 'Only me (draft)' }, { value: 'published', label: 'Everyone' }]} />
              <Switch id="featured" label="Feature on the home page" checked={values.featured} onChange={(featured) => setField('featured', featured)} />
            </section>
            <SectionedForm fields={PROJECT_FIELDS} form={form} />
          </>
        ) : (
          <EntryList
            entries={values.blocks}
            registry={BLOCKS}
            path="blocks"
            noun="block"
            max={MAX_BLOCKS}
            onChange={(update) => setField('blocks', update)}
            openId={openId}
            onOpen={onOpen}
            onFocus={onFocus}
            Picker={BlockPicker}
            empty={{ title: 'No case study yet', text: 'Start from a ready-made chapter such as “Project overview”, or add single blocks.' }}
          />
        )}
      </div>
    </div>
  );
};

const ProjectEditor = ({ id }) => {
  const navigate = useNavigate();
  const notify = useToast();
  const isNew = id === 'new';
  const [tab, setTab] = useState('details');
  const [openId, setOpenId] = useState(null);
  const [focus, setFocus] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const editor = useEditor({
    load: async () => {
      const project = isNew ? { ...emptyValues(PROJECT_FIELDS), status: 'draft', featured: false, blocks: [] } : await adminApi.project(id);
      return { doc: project, values: valuesOf(project) };
    },
    clean: normalizeProjectInput,
    validate: validateProject,
    save: async (values, { revision }) => {
      const project = isNew ? await adminApi.createProject(values) : await adminApi.saveProject(id, { ...values, revision });
      if (isNew) {
        editor.guard.allowLeaving();
        navigate(`/admin/projects/${project.id}`, { replace: true });
      }
      return { doc: project, values: valuesOf(project), message: project.status === 'published' ? 'Saved. Visitors see it now.' : 'Draft saved. Only you can see it.' };
    },
  });
  const { doc, form } = editor;
  const slug = doc?.slug;
  const patch = useMemo(() => (form.values && !isNew ? { project: { ...form.values, id, slug } } : {}), [form.values, id, isNew, slug]);
  const isPublic = form.values?.status === 'published';
  const movedAddress = doc?.status === 'published' && form.values && slugify(form.values.slug || form.values.title) !== slug;

  return (
    <EditorShell
      editor={editor}
      isNew={isNew}
      title={form.values?.title || (isNew ? 'New project' : 'Project')}
      back={{ to: '/admin/projects', label: 'Projects' }}
      badge={!isNew && doc && (doc.status === 'published' ? <StatusBadge tone="live">Public</StatusBadge> : <StatusBadge tone="draft">Draft</StatusBadge>)}
      saveLabel={isPublic ? 'Save and publish' : 'Save draft'}
      nameOf={form.values && nameOf(form.values)}
      preview={doc && !isNew ? {
        path: `/projects/${slug}`,
        patch,
        focus,
        onSelect: (selected) => {
          if (!form.values.blocks.some((block) => block.id === selected)) return;
          setTab('blocks');
          setOpenId(selected);
          setTimeout(() => document.querySelector(`[data-key="${CSS.escape(selected)}"]`)?.scrollIntoView({ block: 'start' }), 60);
        },
      } : null}
      versions={doc && !isNew ? { kind: 'project', id, apply: (data) => form.setValues(valuesOf(data)) } : null}
      actions={isNew || !doc ? [] : [
        doc.status === 'published' && { label: 'Open case study', icon: 'external-link', href: `/projects/${slug}` },
        { label: 'Delete project', icon: 'close', danger: true, onSelect: () => setDeleting(true) },
      ].filter(Boolean)}
      aside={
        <ConfirmDialog
          open={deleting}
          title={`Delete “${doc?.title}”?`}
          confirmLabel="Delete project"
          danger
          onCancel={() => setDeleting(false)}
          onConfirm={async () => {
            setDeleting(false);
            try {
              await adminApi.deleteProject(id);
              editor.guard.allowLeaving();
              notify(`“${doc.title}” was deleted.`);
              navigate('/admin/projects');
            } catch (error) {
              notify(error.message, { tone: 'error' });
            }
          }}
        >
          The project and its case study are removed for good.
        </ConfirmDialog>
      }
    >
      {isNew && <Notice>The live preview appears after the first save. A title is enough to start.</Notice>}
      {movedAddress && <Notice tone="yellow" icon="link">The page address changes when you save. Links to the old address stop working.</Notice>}
      {form.values && <ProjectForm form={form} tab={tab} setTab={setTab} openId={openId} onOpen={setOpenId} onFocus={(target) => setFocus({ id: target })} />}
    </EditorShell>
  );
};

const ProjectEditorPage = () => {
  const { id } = useParams();
  return <ProjectEditor key={id} id={id} />;
};

export default ProjectEditorPage;
