// Small decorative drawings: pins, clips, corner folds and doodles.
import Icon from './Icon';

export const Pin = ({ className = '' }) => (
  <svg className={`pin ${className}`} viewBox="0 0 22 26" aria-hidden="true">
    <path d="M12 15l5 10" stroke="#8d8d8d" strokeWidth="1.6" strokeLinecap="round" />
    <ellipse cx="11.500" cy="14" rx="7" ry="4.500" fill="#a90f22" />
    <path d="M7 5.500l-.8 8c1.800 2.200 8 2.300 9.800 0L15 5.500z" fill="#d61f35" />
    <ellipse cx="11" cy="5.200" rx="5.800" ry="3.800" fill="#ef3b4f" />
    <ellipse cx="9.200" cy="4.200" rx="1.800" ry="1" fill="#ff9aa5" />
  </svg>
);

export const Clip = ({ className = '', color }) => (
  <svg className={`clip ${className}`} viewBox="0 0 34 46" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" style={color && { color }} aria-hidden="true">
    <path d="M9 14l11 17a6 6 0 0 1-10 6.600L4 28" /><path d="M9 14a5.500 5.500 0 0 1 9.300-5.800L29 25a9 9 0 0 1-3 13" /><path d="M20 31L11 17" opacity=".35" />
  </svg>
);

export const Laurel = ({ flip }) => (
  <svg className="laurel" viewBox="0 0 48 96" fill="currentColor" style={flip && { transform: 'scaleX(-1)' }} aria-hidden="true">
    <path d="M42 92C18 82 8 58 18 8l2.500.6C12 56 21 78 43 89.500z" />
    {[[17, 14, -18], [12, 27, -34], [10, 41, -48], [12, 55, -62], [18, 68, -78], [28, 79, -96]].map(([x, y, angle]) => (
      <ellipse key={y} cx={x - 5} cy={y} rx="8.500" ry="4" transform={`rotate(${angle + 58} ${x} ${y})`} />
    ))}
    {[[24, 20, 118], [20, 35, 104], [20, 49, 92], [25, 62, 76], [33, 73, 62]].map(([x, y, angle]) => (
      <ellipse key={y} cx={x + 4} cy={y - 2} rx="7.500" ry="3.500" transform={`rotate(${angle} ${x} ${y})`} />
    ))}
  </svg>
);

const D = ({ viewBox, width, children, ...style }) => (
  <svg className="doodle" viewBox={viewBox} width={width} style={style} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

/** Scribbles in the page margins; only drawn where there is room beside the text. */
export const Doodles = ({ seed = 0 }) => {
  const flip = seed % 2 === 1;
  const [near, far] = flip ? ['right', 'left'] : ['left', 'right'];
  return (
    <>
      <D viewBox="0 0 150 130" width="128" top="13%" {...{ [near]: '3%' }} rotate="-14deg">
        <g stroke="#cfe83f" strokeWidth="7"><path d="M12 24C34 6 92 4 128 10c4 34-26 58-62 54C34 60 14 44 12 24z" /><path d="M40 78c20-6 62-8 96-4-2 30-28 48-58 44-22-4-36-20-38-40z" /></g>
      </D>
      <D viewBox="0 0 90 22" width="82" top="30%" {...{ [far]: '4%' }} rotate="8deg">
        <path d="M3 14c8-14 12 8 20-3s10 10 19 0 11 9 20-1 12 6 25-2" stroke="#f3c93e" strokeWidth="3" />
      </D>
      <D viewBox="0 0 60 60" width="46" bottom="26%" {...{ [near]: '9%' }}>
        <path d="M46 8L10 24l15 7 6 16z" fill="#6fa8f5" stroke="#252525" strokeWidth="2.500" /><path d="M28 32L12 50" stroke="#252525" strokeWidth="4" />
      </D>
      <D viewBox="0 0 110 80" width="98" bottom="20%" {...{ [far]: '6%' }}>
        <path d="M6 22l12-9 9 13-13 8z" fill="#65d79b" /><path d="M40 30l18-12 10 14 18-10 8 16-14 6-10-10-16 12z" fill="#f8b9bd" /><path d="M62 60l8-10 8 10-8 11z" fill="#4c9af0" />
      </D>
      <D viewBox="0 0 90 70" width="76" top="7%" {...{ [far]: '14%' }}>
        <g stroke="#7ab6ee" strokeWidth="5">{[[8, 10], [32, 10], [56, 10], [20, 28], [44, 28], [32, 46]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y}c3 9 13 9 16 0`} />)}</g>
      </D>
      <D viewBox="0 0 60 40" width="44" top="6%" {...{ [near]: '17%' }}>
        <path d="M14 34a9 9 0 0 1-1-18C14 6 30 2 36 13c9-3 17 3 15 12 0 6-4 9-9 9z" fill="#6b8fd0" stroke="#252525" strokeWidth="2.500" />
      </D>
    </>
  );
};

/** Tilted paper sticker with a round icon badge. */
export const Sticker = ({ text, icon, color = 'blue', className = '', style }) =>
  text ? (
    <span className={`sticker c-${color} ${className}`} style={style}>
      {icon && <span className="sticker-badge"><Icon name={icon} /></span>}
      {text}
    </span>
  ) : null;

/** The label above a heading, in the style chosen for it. */
export const Label = ({ chip }) => {
  if (!chip?.text) return null;
  if (chip.style === 'sticker') return <Sticker text={chip.text} icon={chip.icon} color={chip.color} className="label-sticker" />;
  if (chip.style === 'plain') return <p className="small soft row"><Icon name={chip.icon} />{chip.text}</p>;
  return <p className={`pill c-${chip.color}`}><Icon name={chip.icon} />{chip.text}</p>;
};
