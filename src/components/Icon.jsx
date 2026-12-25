import { memo } from 'react';

/** An icon from public/icons.svg, or an uploaded one when `name` is an address. */
const Icon = ({ name, className = '', label }) => {
  if (!name) return null;
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  if (/^(\/|https?:)/.test(name)) {
    return <img src={name} alt={label ?? ''} className={`icon icon-image ${className}`} loading="lazy" decoding="async" />;
  }
  return (
    <svg className={`icon ${className}`} {...a11y} focusable="false">
      <use href={`/icons.svg#${name}`} />
    </svg>
  );
};

export default memo(Icon);
