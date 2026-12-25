import { useState } from 'react';
import { Link } from 'react-router';
import { SETTINGS } from '../../../shared/cms/settings';
import { starterProjects } from '../../../shared/cms/starterProjects';
import Icon from '../../components/Icon';
import { useResource } from '../../lib/resource';
import { adminApi } from '../api';
import { useAuth, useToast } from '../context';
import { EmptyState, ErrorState, Loading, PageHeader } from '../ui/basics';
import { exactTime, fileSize, plural, timeAgo } from '../ui/format';

const Setup = ({ onDone }) => {
  const notify = useToast();
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    try {
      await adminApi.setup();
      notify('Your content is ready to edit.');
      onDone();
    } catch (error) {
      notify(error.message, { tone: 'error' });
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeader title="Set up your content" />
      <section className="panel max-w-2xl p-5 sm:p-7">
        <span className="grid size-14 -rotate-6 place-items-center rounded-2xl bg-lemon text-2xl"><Icon name="rocket" /></span>
        <h2 className="mt-4">One step before you can edit</h2>
        <p className="mt-2 max-w-[60ch] text-soft">The site currently shows its built-in content. Setting up copies the pages, texts, menus and settings into your database, so you can change every one of them here.</p>
        <ul className="mt-4 grid gap-2">
          {['Projects and profile details you already have are kept.', 'Nothing changes for visitors.', 'It takes a few seconds and only happens once.'].map((line) => (
            <li key={line} className="flex gap-2"><Icon name="check" className="mt-0.5 text-success" /> {line}</li>
          ))}
        </ul>
        <button type="button" className="btn btn-primary mt-6" onClick={start} disabled={busy}>{busy ? 'Setting up…' : 'Set up my content'}</button>
      </section>
    </>
  );
};

// Projects from the earlier site that nobody has saved here yet.
const starterSlugs = new Set(starterProjects.map((project) => project.slug));
const isUnchecked = (project) => project.revision <= 1 && project.status === 'published' && starterSlugs.has(project.slug);

const reminders = ({ counts, profile }, unchecked) => [
  counts.drafts > 0 && { icon: 'file-text', text: `${plural(counts.drafts, 'page has', 'pages have')} changes that are not published.`, to: '/admin/pages', action: 'Review' },
  counts.samples > 0 && { icon: 'quote', text: `${plural(counts.samples, 'testimonial is', 'testimonials are')} sample text. Replace or hide ${counts.samples === 1 ? 'it' : 'them'} before you share the site.`, to: '/admin/content/testimonials', action: 'Replace' },
  unchecked > 0 && { icon: 'trophy', text: `${plural(unchecked, 'project has', 'projects have')} results and quotes carried over from your earlier site. Check that they are right, then save.`, to: '/admin/projects', action: 'Check' },
  !profile.resume && { icon: 'download', text: 'There is no résumé yet, so “Download résumé” buttons are not shown.', to: '/admin/profile', action: 'Add it' },
  !profile.email && { icon: 'mail', text: 'Your profile has no email address.', to: '/admin/profile', action: 'Add it' },
  counts.noCover > 0 && { icon: 'image', text: `${plural(counts.noCover, 'public project has', 'public projects have')} no cover image.`, to: '/admin/projects', action: 'Add images' },
  counts.featured === 0 && counts.published > 0 && { icon: 'star', text: 'No project is featured on the home page.', to: '/admin/projects', action: 'Choose' },
].filter(Boolean);

const CHANGE_LINK = { project: (id) => `/admin/projects/${id}`, page: (id) => `/admin/pages/${id}`, setting: (id) => `/admin/settings/${id}` };
const CHANGE_KIND = { project: 'Project', page: 'Page', setting: 'Settings' };

const Panel = ({ title, link, children }) => (
  <section className="panel px-4 pt-2 pb-4 sm:px-5">
    <div className="mb-1 flex min-h-11 items-center justify-between gap-3">
      <h2>{title}</h2>
      {link && <Link to={link.to} className="link inline-flex min-h-11 items-center">{link.label}</Link>}
    </div>
    {children}
  </section>
);

const DashboardPage = () => {
  const { admin } = useAuth();
  const { data, error, isLoading, reload } = useResource('admin:overview', adminApi.overview, { maxAgeMs: 10_000 });
  const { data: projects = [] } = useResource('admin:projects', adminApi.projects, { maxAgeMs: 10_000 });
  if (isLoading) return <Loading />;
  if (!data) return <ErrorState error={error} onRetry={reload} />;
  if (!data.installed) return <Setup onDone={reload} />;

  const { counts, messages, changes, profile } = data;
  const tasks = reminders(data, projects.filter(isUnchecked).length);
  const tiles = [
    { label: 'Public projects', value: counts.published, note: `${counts.projects} in total`, to: '/admin/projects', className: 'bg-pink' },
    { label: 'Pages', value: counts.pages, note: counts.drafts ? plural(counts.drafts, 'draft') : 'No open drafts', to: '/admin/pages', className: 'bg-blue' },
    { label: 'Unread messages', value: counts.unread, note: counts.unread ? 'Waiting for you' : 'All read', to: '/admin/messages', className: 'bg-yellow' },
    { label: 'Uploaded files', value: counts.files, note: counts.files ? fileSize(counts.storage) : 'Nothing yet', to: '/admin/media', className: 'bg-green' },
  ];
  const name = (profile.name || admin?.name || '').split(' ')[0];

  return (
    <>
      <PageHeader
        title={name ? `Hello, ${name}` : 'Dashboard'}
        description={tasks.length ? 'Here is what still needs you.' : 'Everything is in place.'}
        actions={
          <>
            <Link to="/admin/pages" className="btn btn-secondary"><Icon name="layers" /> Edit pages</Link>
            <Link to="/admin/projects/new" className="btn btn-primary"><Icon name="plus" /> New project</Link>
          </>
        }
      />
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((tile) => (
          <li key={tile.label}>
            <Link to={tile.to} className={`flex h-full flex-col rounded-2xl p-4 transition-transform hover:-translate-y-0.5 sm:p-5 ${tile.className}`}>
              <span className="text-3xl font-bold">{tile.value}</span>
              <span className="mt-1 font-semibold">{tile.label}</span>
              <span className="text-sm text-soft">{tile.note}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-2">
        <div className="grid gap-5">
        {tasks.length > 0 && (
          <Panel title="To do">
            <ul className="divide-y divide-line">
              {tasks.map((task) => (
                <li key={task.text} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                  <Icon name={task.icon} />
                  <p className="min-w-0 flex-1 basis-40">{task.text}</p>
                  <Link to={task.to} className="btn btn-secondary btn-sm" aria-label={`${task.action}: ${task.text}`}>{task.action}</Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Panel title="Recently changed">
          <ul className="divide-y divide-line">
            {changes.map((change) => (
              <li key={`${change.type}-${change.id}`}>
                <Link to={CHANGE_LINK[change.type](change.id)} className="flex min-h-11 items-center justify-between gap-3 rounded-lg py-2 hover:bg-canvas">
                  <span className="min-w-0"><span className="font-semibold">{change.type === 'setting' ? (SETTINGS[change.title]?.label ?? change.title) : change.title}</span> <span className="text-sm text-mute">{CHANGE_KIND[change.type]}</span></span>
                  <span className="shrink-0 text-sm text-mute" title={exactTime(change.at)}>{timeAgo(change.at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        </div>
        <Panel title="Recent messages" link={{ to: '/admin/messages', label: 'All messages' }}>
          {messages.length === 0 ? (
            <EmptyState icon="mail" title="No messages yet">Messages from the contact form arrive here.</EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {messages.map((message) => (
                <li key={message.id}>
                  <Link to="/admin/messages" className="block rounded-lg py-2.5 hover:bg-canvas">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className={message.read ? 'font-medium' : 'font-bold'}>{message.name}{!message.read && <span className="badge ml-2 bg-lemon">New</span>}</span>
                      <span className="shrink-0 text-sm text-mute">{timeAgo(message.createdAt)}</span>
                    </span>
                    <span className="line-clamp-1 text-soft">{message.message}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
};

export default DashboardPage;
