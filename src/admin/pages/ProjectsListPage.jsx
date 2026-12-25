import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import Icon from '../../components/Icon';
import { imageAt } from '../../lib/images';
import { adminApi } from '../api';
import { useToast } from '../context';
import ConfirmDialog from '../ui/ConfirmDialog';
import ListRow from '../ui/ListRow';
import Sortable from '../ui/Sortable';
import { EmptyState, ErrorState, Loading, PageHeader, SearchInput, Segmented, StatusBadge } from '../ui/basics';
import { timeAgo } from '../ui/format';
import { useList } from '../useList';

const TINTS = { pink: 'bg-pink', blue: 'bg-blue', yellow: 'bg-yellow', lemon: 'bg-lemon', green: 'bg-green', purple: 'bg-purple' };

const ProjectsListPage = () => {
  const navigate = useNavigate();
  const notify = useToast();
  const { items, error, reload, update, remove, move } = useList(adminApi.projects);
  const [query, setQuery] = useState('');
  const [status, setStatusFilter] = useState('all');
  const [category, setCategory] = useState('');
  const [deleting, setDeleting] = useState(null);

  const projects = items ?? [];
  const categories = [...new Set(projects.map((project) => project.category).filter(Boolean))].sort();
  const needle = query.trim().toLowerCase();
  const filtered = Boolean(needle) || status !== 'all' || Boolean(category);
  const fits = { all: () => true, published: (project) => project.status === 'published', draft: (project) => project.status !== 'published', featured: (project) => project.featured };
  const visible = projects.filter(
    (project) => fits[status](project) && (!category || project.category === category) && `${project.title} ${project.subtitle} ${project.category}`.toLowerCase().includes(needle),
  );
  const count = (name) => projects.filter(fits[name]).length;
  const clear = () => {
    setQuery('');
    setStatusFilter('all');
    setCategory('');
  };

  const setStatus = (project, next) =>
    update(project.id, { status: next }, () => adminApi.patchProject(project.id, { status: next }), next === 'published' ? `“${project.title}” is now public.` : `“${project.title}” is hidden from visitors.`);
  const setFeatured = (project, featured) =>
    update(project.id, { featured }, () => adminApi.patchProject(project.id, { featured }), featured ? `“${project.title}” is featured.` : `“${project.title}” is no longer featured.`);
  const duplicate = async (project) => {
    try {
      const source = await adminApi.project(project.id);
      const taken = new Set(projects.map((item) => item.slug));
      let slug = `${source.slug}-copy`;
      for (let number = 2; taken.has(slug); number += 1) slug = `${source.slug}-copy-${number}`;
      const copy = await adminApi.createProject({ ...source, title: `${source.title} copy`, slug, status: 'draft', featured: false });
      notify('Project duplicated as a draft.');
      navigate(`/admin/projects/${copy.id}`);
    } catch (problem) {
      notify(problem.message, { tone: 'error' });
    }
  };

  return (
    <>
      <PageHeader
        title="Projects"
        description="Drag to change the order on the site. Featured projects appear on the home page."
        actions={<Link to="/admin/projects/new" className="btn btn-primary"><Icon name="plus" /> New project</Link>}
      />
      {error && !items && <ErrorState error={error} onRetry={reload} />}
      {!items && !error && <Loading />}
      {items && items.length === 0 && (
        <EmptyState title="No projects yet" action={<Link to="/admin/projects/new" className="btn btn-primary">Add your first project</Link>}>
          A project has a card with a cover image, and a case study you build from blocks.
        </EmptyState>
      )}
      {items && items.length > 0 && (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Segmented
              name="status"
              legend="Show"
              hideLegend
              value={status}
              onChange={setStatusFilter}
              options={[
                { value: 'all', label: 'All', count: projects.length },
                { value: 'published', label: 'Public', count: count('published') },
                { value: 'draft', label: 'Drafts', count: count('draft') },
                { value: 'featured', label: 'Featured', count: count('featured') },
              ]}
            />
            {categories.length > 1 && (
              <select className="input w-auto max-w-full" value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Category">
                <option value="">All categories</option>
                {categories.map((name) => <option key={name}>{name}</option>)}
              </select>
            )}
            <SearchInput value={query} onChange={setQuery} label="Search projects" />
          </div>
          {filtered && (
            <p className="mb-3 text-soft" role="status">
              Showing {visible.length} of {projects.length}. Clear the filters to change the order.{' '}
              <button type="button" className="link min-h-11 pointer-fine:min-h-0" onClick={clear}>Clear filters</button>
            </p>
          )}
          {visible.length === 0 ? (
            <EmptyState icon="search" title="Nothing matches">Try another word or clear the filters.</EmptyState>
          ) : (
            <Sortable items={visible} getKey={(project) => project.id} itemLabel={(project) => project.title} disabled={filtered} onMove={(from, to) => move(from, to, adminApi.orderProjects)}>
              {(project, index, handle) => (
                <ListRow
                  handle={handle}
                  to={`/admin/projects/${project.id}`}
                  title={project.title}
                  subtitle={[project.category, `edited ${timeAgo(project.updatedAt)}`].filter(Boolean).join(', ')}
                  media={
                    <span className={`grid h-12 w-16 shrink-0 place-items-center overflow-hidden rounded-lg ${TINTS[project.accent] ?? 'bg-canvas-deep'}`}>
                      {project.coverImage?.url ? <img src={imageAt(project.coverImage, 160)} alt="" loading="lazy" className="size-full object-cover" /> : <Icon name="image" />}
                    </span>
                  }
                  badges={
                    <>
                      {!project.coverImage?.url && <StatusBadge tone="error">No cover</StatusBadge>}
                      {project.featured && <StatusBadge tone="sample"><Icon name="star" /> Featured</StatusBadge>}
                      {project.status === 'published' ? <StatusBadge tone="live">Public</StatusBadge> : <StatusBadge tone="draft">Draft</StatusBadge>}
                    </>
                  }
                  menu={[
                    { label: 'Edit', icon: 'folder', onSelect: () => navigate(`/admin/projects/${project.id}`) },
                    project.status === 'published' && { label: 'Open case study', icon: 'external-link', href: `/projects/${project.slug}` },
                    { label: 'Move up', icon: 'arrow-down', iconClass: 'rotate-180', disabled: filtered || index === 0, onSelect: () => move(index, index - 1, adminApi.orderProjects) },
                    { label: 'Move down', icon: 'arrow-down', disabled: filtered || index === visible.length - 1, onSelect: () => move(index, index + 1, adminApi.orderProjects) },
                    { label: project.featured ? 'Stop featuring' : 'Feature on the home page', icon: 'star', onSelect: () => setFeatured(project, !project.featured) },
                    project.status === 'published'
                      ? { label: 'Unpublish', icon: 'eye', onSelect: () => setStatus(project, 'draft') }
                      : { label: 'Publish', icon: 'eye', onSelect: () => setStatus(project, 'published') },
                    { label: 'Duplicate', icon: 'copy', onSelect: () => duplicate(project) },
                    { label: 'Delete', icon: 'close', danger: true, onSelect: () => setDeleting(project) },
                  ]}
                />
              )}
            </Sortable>
          )}
        </>
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete “${deleting?.title}”?`}
        confirmLabel="Delete project"
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          remove(deleting.id, () => adminApi.deleteProject(deleting.id), `“${deleting.title}” was deleted.`);
          setDeleting(null);
        }}
      >
        The project and its case study are removed for good. To hide it for now, unpublish it instead.
      </ConfirmDialog>
    </>
  );
};

export default ProjectsListPage;
