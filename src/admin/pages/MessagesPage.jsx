import { useState } from 'react';
import Icon from '../../components/Icon';
import { adminApi } from '../api';
import ConfirmDialog from '../ui/ConfirmDialog';
import { EmptyState, ErrorState, Loading, PageHeader, SearchInput, Segmented } from '../ui/basics';
import { exactTime, timeAgo } from '../ui/format';
import { useList } from '../useList';

const FILTERS = {
  all: (message) => !message.archived,
  unread: (message) => !message.read && !message.archived,
  archived: (message) => message.archived,
};
const EMPTY = {
  all: ['No messages yet', 'Messages sent with the contact form on your site arrive here.'],
  unread: ['Nothing new', 'You have read every message.'],
  archived: ['No archived messages', 'Archive a message to keep it without having it in the way.'],
};

const replyTo = ({ name, email, message }) => {
  const quoted = message.split('\n').map((line) => `> ${line}`).join('\n');
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent('Re: your message')}&body=${encodeURIComponent(`Hi ${name},\n\n\n\n${quoted.slice(0, 1200)}`)}`;
};

const MessageCard = ({ message, open, onToggle, onPatch, onDelete }) => {
  const panel = `message-${message.id}`;
  return (
    <article className="panel" aria-label={`Message from ${message.name}`}>
      <h2 className="text-base">
        <button type="button" className="flex min-h-16 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left hover:bg-canvas" aria-expanded={open} aria-controls={panel} onClick={onToggle}>
          <span className={`size-2.5 shrink-0 rounded-full ${message.read ? 'bg-transparent' : 'bg-accent'}`} />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className={message.read ? 'font-medium' : 'font-bold'}>{message.name}{!message.read && <span className="sr-only"> (unread)</span>}</span>
              <time dateTime={message.createdAt} title={exactTime(message.createdAt)} className="text-sm font-normal text-mute">{timeAgo(message.createdAt)}</time>
            </span>
            {!open && <span className="block truncate font-normal text-soft">{message.message}</span>}
          </span>
        </button>
      </h2>
      {open && (
        <div id={panel} className="border-t border-line px-4 py-4 sm:pl-10">
          <p className="text-sm text-soft"><a className="link inline-block py-2" href={`mailto:${message.email}`}>{message.email}</a>, {exactTime(message.createdAt)}</p>
          <p className="mt-2 max-w-[70ch] whitespace-pre-wrap">{message.message}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={replyTo(message)} className="btn btn-primary"><Icon name="mail" /> Reply by email</a>
            <button type="button" className="btn btn-secondary" onClick={() => onPatch({ read: false }, 'Marked as unread.')}>Mark as unread</button>
            <button type="button" className="btn btn-secondary" onClick={() => onPatch({ archived: !message.archived }, message.archived ? 'Moved back to the inbox.' : 'Archived.')}>{message.archived ? 'Move to inbox' : 'Archive'}</button>
            <button type="button" className="btn btn-ghost text-danger" onClick={onDelete}>Delete</button>
          </div>
        </div>
      )}
    </article>
  );
};

const MessagesPage = () => {
  const { items, error, reload, update, remove } = useList(adminApi.messages);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const messages = items ?? [];
  const needle = query.trim().toLowerCase();
  // The open message stays in place although reading it takes it out of “Unread”.
  const visible = messages.filter(
    (message) => (FILTERS[filter](message) || (message.id === openId && !message.archived && filter === 'unread')) && `${message.name} ${message.email} ${message.message}`.toLowerCase().includes(needle),
  );
  const patch = (message, changes, text) => {
    if (changes.read === false || changes.archived !== undefined) setOpenId(null);
    update(message.id, changes, () => adminApi.patchMessage(message.id, changes), text);
  };
  const toggle = (message) => {
    setOpenId(openId === message.id ? null : message.id);
    if (openId !== message.id && !message.read) patch(message, { read: true });
  };

  return (
    <>
      <PageHeader title="Messages" description="Sent with the contact form on your site." />
      {error && !items && <ErrorState error={error} onRetry={reload} />}
      {!items && !error && <Loading />}
      {items && (
        <div className="max-w-4xl">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Segmented
              name="message-filter"
              legend="Show"
              hideLegend
              value={filter}
              onChange={(value) => {
                setFilter(value);
                setOpenId(null);
              }}
              options={[['all', 'Inbox'], ['unread', 'Unread'], ['archived', 'Archived']].map(([value, label]) => ({ value, label, count: messages.filter(FILTERS[value]).length }))}
            />
            {messages.length > 0 && <SearchInput value={query} onChange={setQuery} label="Search messages" />}
          </div>
          {visible.length === 0 ? (
            needle ? <EmptyState icon="search" title="Nothing matches">Try another word.</EmptyState> : <EmptyState icon="mail" title={EMPTY[filter][0]}>{EMPTY[filter][1]}</EmptyState>
          ) : (
            <ul className="grid gap-2">
              {visible.map((message) => (
                <li key={message.id}>
                  <MessageCard message={message} open={openId === message.id} onToggle={() => toggle(message)} onPatch={(changes, text) => patch(message, changes, text)} onDelete={() => setDeleting(message)} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this message?"
        confirmLabel="Delete message"
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          remove(deleting.id, () => adminApi.deleteMessage(deleting.id), 'Message deleted.');
          setDeleting(null);
        }}
      >
        The message from {deleting?.name} is removed for good.
      </ConfirmDialog>
    </>
  );
};

export default MessagesPage;
