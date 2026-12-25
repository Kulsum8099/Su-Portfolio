import { useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { slugify } from '../../../shared/content';
import { normalizePageInput, validatePage } from '../../../shared/normalize';
import Icon from '../../components/Icon';
import { adminApi } from '../api';
import { useToast } from '../context';
import { FieldMessage } from '../fields/shell';
import { describe } from '../fields/describe';
import ConfirmDialog from '../ui/ConfirmDialog';
import Dialog from '../ui/Dialog';
import ListRow from '../ui/ListRow';
import Sortable from '../ui/Sortable';
import { ErrorState, Loading, PageHeader, StatusBadge } from '../ui/basics';
import { plural, timeAgo } from '../ui/format';
import { useList } from '../useList';

const addressOf = (page) => (page.slug === 'home' ? '/' : `/${page.slug}`);

const NewPageForm = ({ onCreated }) => {
  const id = useId();
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const address = slug ?? slugify(title);

  const submit = async (event) => {
    event.preventDefault();
    const input = normalizePageInput({ title, slug: address, sections: [] });
    const found = validatePage(input);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      onCreated(await adminApi.createPage(input));
    } catch (error) {
      setErrors(Object.keys(error.fields ?? {}).length ? error.fields : { title: error.message });
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <div>
        <label htmlFor={`${id}-title`} className="mb-1 block font-semibold">Page name</label>
        <input id={`${id}-title`} className="input" value={title} onChange={(event) => setTitle(event.target.value)} {...describe(`${id}-title`, errors.title)} autoFocus />
        <FieldMessage id={`${id}-title`} error={errors.title} />
      </div>
      <div>
        <label htmlFor={`${id}-slug`} className="mb-1 block font-semibold">Address</label>
        <input id={`${id}-slug`} className="input" value={address} onChange={(event) => setSlug(event.target.value)} {...describe(`${id}-slug`, errors.slug, true)} />
        <FieldMessage id={`${id}-slug`} error={errors.slug} hint={`Visitors open it at /${slugify(address) || '…'}`} />
      </div>
      <button type="submit" className="btn btn-primary justify-self-end" disabled={busy}>{busy ? 'Creating…' : 'Create page'}</button>
    </form>
  );
};

const PagesListPage = () => {
  const navigate = useNavigate();
  const notify = useToast();
  const { items, error, reload, update, remove, move } = useList(adminApi.pages);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const setStatus = (page, status) =>
    update(page.id, { status }, () => adminApi.patchPage(page.id, { status }), status === 'published' ? `“${page.title}” is now public.` : `“${page.title}” is hidden from visitors.`);
  const duplicate = async (page) => {
    try {
      const source = await adminApi.page(page.id);
      const taken = new Set(items.map((item) => item.slug));
      let slug = `${source.slug}-copy`;
      for (let count = 2; taken.has(slug); count += 1) slug = `${source.slug}-copy-${count}`;
      const copy = await adminApi.createPage({ ...source, title: `${source.title} copy`.slice(0, 80), slug });
      notify('Page duplicated. Only you can see the copy until you publish it.');
      navigate(`/admin/pages/${copy.id}`);
    } catch (problem) {
      notify(problem.message, { tone: 'error' });
    }
  };

  return (
    <>
      <PageHeader
        title="Pages"
        description="Each page is made of sections you can add, reorder and hide. Menus are edited under Navigation."
        actions={<button type="button" className="btn btn-primary" onClick={() => setCreating(true)}><Icon name="plus" /> New page</button>}
      />
      {error && !items && <ErrorState error={error} onRetry={reload} />}
      {!items && !error && <Loading />}
      {items && (
        <Sortable items={items} getKey={(page) => page.id} itemLabel={(page) => page.title} onMove={(from, to) => move(from, to, adminApi.orderPages)}>
          {(page, index, handle) => (
            <ListRow
              handle={handle}
              to={`/admin/pages/${page.id}`}
              title={page.title}
              subtitle={`${addressOf(page)}, ${plural(page.sectionCount, 'section')}, edited ${timeAgo(page.updatedAt)}`}
              badges={
                <>
                  {page.hasDraft && <StatusBadge tone="draft">Unpublished changes</StatusBadge>}
                  {page.status === 'published' ? <StatusBadge tone="live">Public</StatusBadge> : <StatusBadge tone="hidden">Not published</StatusBadge>}
                </>
              }
              menu={[
                { label: 'Edit', icon: 'layers', onSelect: () => navigate(`/admin/pages/${page.id}`) },
                page.status === 'published' && { label: 'Open page', icon: 'external-link', href: addressOf(page) },
                { label: 'Move up', icon: 'arrow-down', iconClass: 'rotate-180', disabled: index === 0, onSelect: () => move(index, index - 1, adminApi.orderPages) },
                { label: 'Move down', icon: 'arrow-down', disabled: index === items.length - 1, onSelect: () => move(index, index + 1, adminApi.orderPages) },
                page.slug !== 'home' && (page.status === 'published'
                  ? { label: 'Unpublish', icon: 'eye', onSelect: () => setStatus(page, 'draft') }
                  : { label: 'Publish', icon: 'eye', onSelect: () => setStatus(page, 'published') }),
                { label: 'Duplicate', icon: 'copy', onSelect: () => duplicate(page) },
                !page.system && { label: 'Delete', icon: 'close', danger: true, onSelect: () => setDeleting(page) },
              ]}
            />
          )}
        </Sortable>
      )}

      <Dialog open={creating} onClose={() => setCreating(false)} title="New page" size="sm">
        <NewPageForm onCreated={(page) => navigate(`/admin/pages/${page.id}`)} />
      </Dialog>
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete “${deleting?.title}”?`}
        confirmLabel="Delete page"
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          remove(deleting.id, () => adminApi.deletePage(deleting.id), `“${deleting.title}” was deleted.`);
          setDeleting(null);
        }}
      >
        The page and its sections are removed for good. Links to it will show “page not found”.
      </ConfirmDialog>
    </>
  );
};

export default PagesListPage;
