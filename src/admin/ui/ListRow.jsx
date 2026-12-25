import { Link } from 'react-router';
import Menu from './Menu';

/** One entry of a list screen: drag handle, picture, title that opens it, badges and actions. */
const ListRow = ({ handle, media, to, title, subtitle, badges, extra, menu }) => (
  <article className="panel flex items-center gap-1 p-1.5 hover:border-field sm:gap-2" aria-label={title}>
    {handle}
    <Link to={to} className="flex min-h-14 min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-1.5 py-1">
      {media}
      <span className="min-w-0 flex-1 basis-32">
        <span className="line-clamp-2 font-semibold">{title}</span>
        {subtitle && <span className="block truncate text-sm text-soft">{subtitle}</span>}
      </span>
      <span className="flex flex-wrap gap-1.5">{badges}</span>
    </Link>
    {extra}
    <Menu label={`Actions for ${title}`} items={menu} />
  </article>
);

export default ListRow;
