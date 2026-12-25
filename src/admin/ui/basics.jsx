// Small building blocks shared by the admin screens.
import { Link } from 'react-router';
import Icon from '../../components/Icon';
import { useTitle } from '../context';

export const PageHeader = ({ title, description, actions, back }) => {
  useTitle(title);
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 max-w-[65ch]">
        {back && <BackLink {...back} />}
        <h1>{title}</h1>
        {description && <p className="mt-1.5 text-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
};

export const BackLink = ({ to, label }) => (
  <Link to={to} className="-ml-1 inline-flex min-h-11 items-center gap-1 rounded-lg pr-2 font-medium text-soft hover:text-ink">
    <Icon name="chevron-left" /> {label}
  </Link>
);

export const Loading = ({ label = 'Loading…' }) => (
  <div className="flex min-h-60 items-center justify-center gap-3 text-soft" role="status">
    <span className="adm-spin size-5 rounded-full border-2 border-line border-t-ink" aria-hidden="true" />
    {label}
  </div>
);

export const ErrorState = ({ error, onRetry, title = 'This didn’t load' }) => (
  <div className="panel mx-auto max-w-lg p-6 text-center" role="alert">
    <h2>{title}</h2>
    <p className="mt-1.5 text-soft">{error?.message}</p>
    {onRetry && (
      <button type="button" className="btn btn-primary mt-4" onClick={onRetry}>
        Try again
      </button>
    )}
  </div>
);

export const EmptyState = ({ icon = 'folder', title, children, action }) => (
  <div className="rounded-2xl border border-dashed border-field px-5 py-10 text-center">
    <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-blue text-xl">
      <Icon name={icon} />
    </span>
    <h2 className="mt-3">{title}</h2>
    {children && <p className="mx-auto mt-1 max-w-[48ch] text-soft">{children}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const Notice = ({ tone = 'blue', icon = 'lightbulb', children, action }) => (
  <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl px-4 py-3 ${{ blue: 'bg-blue', yellow: 'bg-yellow', pink: 'bg-pink', green: 'bg-green' }[tone]}`}>
    <Icon name={icon} />
    <p className="min-w-0 flex-1 basis-48">{children}</p>
    {action}
  </div>
);

export const Switch = ({ id, checked, onChange, label, hint, hideLabel = false, disabled }) => (
  <label className="flex min-h-11 cursor-pointer items-center gap-3">
    <span className="relative inline-flex shrink-0">
      <input
        id={id}
        type="checkbox"
        role="switch"
        className="peer absolute inset-0 size-full cursor-pointer opacity-0"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        aria-label={hideLabel ? label : undefined}
        aria-describedby={hint ? `${id}-hint` : undefined}
        disabled={disabled}
      />
      <span className="h-6 w-10 rounded-full bg-field transition-colors peer-checked:bg-success peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent peer-disabled:opacity-50" />
      <span className="pointer-events-none absolute top-0.5 left-0.5 size-5 rounded-full bg-white transition-transform peer-checked:translate-x-4" />
    </span>
    {!hideLabel && (
      <span className="min-w-0">
        <span className="font-semibold">{label}</span>
        {hint && <span id={`${id}-hint`} className="block text-sm text-mute">{hint}</span>}
      </span>
    )}
  </label>
);

/** One choice out of a few, all visible. */
export const Segmented = ({ name, legend, value, onChange, options, hideLegend = false, className = '' }) => (
  <fieldset className={`min-w-0 ${className}`}>
    <legend className={hideLegend ? 'sr-only' : 'mb-1.5 font-semibold'}>{legend}</legend>
    <div className="inline-flex max-w-full flex-wrap gap-1 rounded-xl bg-canvas-deep p-1">
      {options.map((option) => (
        <label key={option.value} className="relative">
          <input
            type="radio"
            name={name}
            className="peer absolute inset-0 size-full cursor-pointer opacity-0"
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span className="flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium text-soft peer-checked:bg-white peer-checked:text-ink peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-accent pointer-coarse:min-h-11">
            {option.icon && <Icon name={option.icon} />}
            {option.label}
            {option.count !== undefined && <span className="text-sm text-mute">{option.count}</span>}
          </span>
        </label>
      ))}
    </div>
  </fieldset>
);

export const SearchInput = ({ value, onChange, label = 'Search' }) => (
  <div className="relative min-w-0 flex-1 basis-56">
    <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-mute" />
    <input type="search" className="input pl-10" value={value} onChange={(event) => onChange(event.target.value)} aria-label={label} placeholder={label} />
  </div>
);

export const StatusBadge = ({ tone, children }) => (
  <span className={`badge ${{ live: 'bg-green', draft: 'bg-yellow', sample: 'bg-purple', hidden: '', error: 'bg-pink' }[tone] ?? ''}`}>{children}</span>
);
