import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { COLLECTIONS } from '../../../shared/cms/collections';
import { plainText } from '../../../shared/cms/richtext';
import Icon from '../../components/Icon';
import { imageAt } from '../../lib/images';
import { adminApi } from '../api';
import { useToast } from '../context';
import ConfirmDialog from '../ui/ConfirmDialog';
import ListRow from '../ui/ListRow';
import Sortable from '../ui/Sortable';
import { EmptyState, ErrorState, Loading, Notice, PageHeader, SearchInput, StatusBadge } from '../ui/basics';
import { useList } from '../useList';
import AdminNotFound from './AdminNotFound';

const ABOUT = {
  services: 'Shown on the Services page, and in every section that lists services.',
  testimonials: 'Quotes from people you worked with. Only publish words they really said.',
  faqs: 'Answers to what clients ask most often.',
};
const TINTS = { pink: 'bg-pink', blue: 'bg-blue', yellow: 'bg-yellow', lemon: 'bg-lemon', green: 'bg-green', purple: 'bg-purple' };

const Collection = ({ name }) => {
  const { label, singular, titleField } = COLLECTIONS[name];
  const navigate = useNavigate();
  const notify = useToast();
  const load = useCallback(() => adminApi.entries(name), [name]);
  const { items, error, reload, update, remove, move, change } = useList(load);
  const [query, setQuery] = useState('');
  const [deleting, setDeleting] = useState(null);

  const titleOf = (entry) => plainText(entry?.data[titleField] ?? '') || `Untitled ${singular}`;
  const subtitleOf = ({ data }) => plainText(data.headline || data.quote || data.text || data.answer || '');
  const needle = query.trim().toLowerCase();
  const visible = (items ?? []).filter((entry) => `${titleOf(entry)} ${subtitleOf(entry)}`.toLowerCase().includes(needle));
  const samples = (items ?? []).filter((entry) => entry.data.sample && entry.visible).length;
  const saveOrder = (ids) => adminApi.orderEntries(name, ids);
  const href = (entry) => `/admin/content/${name}/${entry.id}`;

  const duplicate = async (entry) => {
    const data = { ...entry.data, [titleField]: `${entry.data[titleField]} (copy)` };
    const created = await change(null, () => adminApi.createEntry(name, { data, visible: false }));
    if (!created) return;
    notify('Duplicated. The copy is hidden until you show it.');
    navigate(href(created));
  };

  return (
    <>
      <PageHeader title={label} description={ABOUT[name]} actions={<Link to={`/admin/content/${name}/new`} className="btn btn-primary"><Icon name="plus" /> New {singular}</Link>} />
      {error && !items && <ErrorState error={error} onRetry={reload} />}
      {!items && !error && <Loading />}
      {items?.length === 0 && (
        <EmptyState icon="layers" title={`No ${label === 'FAQs' ? label : label.toLowerCase()} yet`} action={<Link to={`/admin/content/${name}/new`} className="btn btn-primary">Add the first {singular}</Link>}>
          Sections that show them stay hidden until there is at least one.
        </EmptyState>
      )}
      {items?.length > 0 && (
        <>
          {samples > 0 && <div className="mb-4"><Notice tone="yellow">{samples === 1 ? 'One testimonial is' : `${samples} testimonials are`} sample text. Replace or hide them before you share the site.</Notice></div>}
          {items.length > 5 && <div className="mb-4 flex"><SearchInput value={query} onChange={setQuery} label={`Search ${label === 'FAQs' ? label : label.toLowerCase()}`} /></div>}
          {visible.length === 0 ? (
            <EmptyState icon="search" title="Nothing matches">Try another word.</EmptyState>
          ) : (
            <Sortable items={visible} getKey={(entry) => entry.id} itemLabel={titleOf} disabled={Boolean(needle)} onMove={(from, to) => move(from, to, saveOrder)}>
              {(entry, index, handle) => {
                const { photo, image, icon, color, sample } = entry.data;
                const picture = [photo, image].find((item) => item?.url);
                return (
                  <ListRow
                    handle={handle}
                    to={href(entry)}
                    title={titleOf(entry)}
                    subtitle={subtitleOf(entry)}
                    media={
                      <span className={`hidden size-11 shrink-0 place-items-center overflow-hidden rounded-lg sm:grid ${TINTS[color] ?? 'bg-canvas-deep'}`}>
                        {picture ? <img src={imageAt(picture, 96)} alt="" loading="lazy" className="size-full object-cover" /> : <Icon name={icon || (name === 'faqs' ? 'help' : 'quote')} />}
                      </span>
                    }
                    badges={
                      <>
                        {sample && <StatusBadge tone="sample">Sample</StatusBadge>}
                        {!entry.visible && <StatusBadge tone="hidden">Hidden</StatusBadge>}
                      </>
                    }
                    menu={[
                      { label: 'Edit', icon: 'file-text', onSelect: () => navigate(href(entry)) },
                      { label: 'Move up', icon: 'arrow-down', iconClass: 'rotate-180', disabled: Boolean(needle) || index === 0, onSelect: () => move(index, index - 1, saveOrder) },
                      { label: 'Move down', icon: 'arrow-down', disabled: Boolean(needle) || index === visible.length - 1, onSelect: () => move(index, index + 1, saveOrder) },
                      { label: entry.visible ? 'Hide' : 'Show', icon: 'eye', onSelect: () => update(entry.id, { visible: !entry.visible }, () => adminApi.patchEntry(name, entry.id, { visible: !entry.visible }), entry.visible ? 'Hidden from visitors.' : 'Visible to visitors.') },
                      { label: 'Duplicate', icon: 'copy', onSelect: () => duplicate(entry) },
                      { label: 'Delete', icon: 'close', danger: true, onSelect: () => setDeleting(entry) },
                    ]}
                  />
                );
              }}
            </Sortable>
          )}
        </>
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete “${deleting ? titleOf(deleting) : ''}”?`}
        confirmLabel={`Delete ${singular}`}
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          remove(deleting.id, () => adminApi.deleteEntry(name, deleting.id), 'Deleted.');
          setDeleting(null);
        }}
      >
        It is removed for good. To take it off the site for now, hide it instead.
      </ConfirmDialog>
    </>
  );
};

const CollectionPage = () => {
  const { name } = useParams();
  return Object.hasOwn(COLLECTIONS, name) ? <Collection key={name} name={name} /> : <AdminNotFound />;
};

export default CollectionPage;
