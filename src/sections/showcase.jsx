// Before/after slider, reasons grid, tools on the cutting mat, and the career credits.
import { useEffect, useRef, useState } from 'react';
import { Buttons } from '../components/Button';
import CompareSlider from '../components/CompareSlider';
import Icon from '../components/Icon';
import Picture from '../components/Picture';
import SmartLink from '../components/SmartLink';
import { Inline } from '../components/Text';
import { useMotion, useOnScreen, useScrollProgress, useSeen } from '../lib/motion';
import { useSite, useText } from '../lib/siteStore';
import Section, { ItemTitle, SectionHead } from './Section';
import { tiltOf } from './place';

export const Comparison = ({ entry }) => (
  <Section entry={entry} className="comparison">
    <div className="wrap">
      <SectionHead data={entry.data} />
      <CompareSlider {...entry.data} sizes="(min-width: 1000px) 880px, 92vw" />
    </div>
  </Section>
);

const Counter = ({ value, suffix }) => {
  const ref = useRef(null);
  const motion = useMotion();
  const seen = useSeen(ref);
  const [shown, setShown] = useState(motion === 'off' ? value : 0);
  useEffect(() => {
    if (!seen || motion === 'off') return;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const part = Math.min(1, (now - start) / 1400);
      setShown(Math.round(value * (1 - (1 - part) ** 3)));
      if (part < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [seen, value, motion]);
  return (
    <span ref={ref} className="counter">
      <span className="sr-only">{value.toLocaleString()}{suffix}</span>
      <span aria-hidden="true">{(motion === 'off' ? value : shown).toLocaleString()}{suffix}</span>
    </span>
  );
};

const Clock = () => {
  const [now, setNow] = useState(() => new Date());
  const ref = useRef(null);
  const visible = useOnScreen(ref);
  useEffect(() => {
    if (!visible) return;
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, [visible]);
  const seconds = now.getSeconds();
  const hands = [[now.getHours() * 30 + now.getMinutes() / 2, 24, 5], [now.getMinutes() * 6, 34, 4], [seconds * 6, 38, 1.5]];
  return (
    <svg ref={ref} className="clock" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="#fff" stroke="#252525" strokeWidth="2.500" />
      {Array.from({ length: 12 }, (_, hour) => <path key={hour} d="M50 7v6" stroke="#252525" strokeWidth={hour % 3 ? 1.5 : 3} transform={`rotate(${hour * 30} 50 50)`} />)}
      {hands.map(([angle, length, width], index) => <path key={width} d={`M50 ${index === 2 ? 60 : 50}V${50 - length}`} stroke={index === 2 ? '#e5322d' : '#252525'} strokeWidth={width} strokeLinecap="round" transform={`rotate(${angle} 50 50)`} />)}
      <circle cx="50" cy="50" r="3" fill="#e5322d" />
    </svg>
  );
};

const Tile = ({ tile }) => {
  const images = tile.images.map((row) => row.image);
  const body = {
    image: () => images[0] && <Picture image={images[0]} sizes="(min-width: 900px) 40vw, 92vw" className="tile-photo" />,
    photos: () => <ul className="photo-pile">{images.map((image, index) => <li key={index} style={{ '--angle': tiltOf(index), '--i': index }}><Picture image={image} sizes="240px" /></li>)}</ul>,
    compare: () => <CompareSlider before={images[0]} after={images[1]} sizes="(min-width: 900px) 30vw, 92vw" />,
    counter: () => (
      <>
        <Counter value={tile.value} suffix={tile.suffix} />
        {images.length > 0 && <ul className="avatars">{images.map((image, index) => <li key={index} className="avatar"><Picture image={image} sizes="48px" alt="" /></li>)}</ul>}
      </>
    ),
    clock: () => <Clock />,
    text: () => null,
  }[tile.type]?.();
  return (
    <li className={`tile fill c-${tile.color} tile-${tile.type} size-${tile.size}`}>
      {tile.type !== 'counter' && body}
      {(tile.title || tile.text || tile.type === 'counter') && (
        <div className="tile-text">
          {tile.icon && <span className="tile-icon"><Icon name={tile.icon} /></span>}
          {tile.type === 'counter' && body}
          {tile.title && <ItemTitle className="title"><Inline text={tile.title} /></ItemTitle>}
          {tile.text && <p className="small soft"><Inline text={tile.text} /></p>}
        </div>
      )}
    </li>
  );
};

export const Bento = ({ entry }) => (
  <Section entry={entry} className="bento-section">
    <div className="wrap">
      <SectionHead data={entry.data} />
      <ul className="bento">{entry.data.tiles.map((tile, index) => <Tile key={index} tile={tile} />)}</ul>
    </div>
  </Section>
);

const ToolMark = ({ tool }) => (
  <span className="tool-mark" style={{ '--tool': tool.color || undefined }}>
    {tool.icon ? <Icon name={tool.icon} /> : <span aria-hidden="true">{tool.abbr || tool.name.slice(0, 2)}</span>}
  </span>
);

const ToolStrip = ({ tools }) => {
  const text = useText();
  const motion = useMotion();
  const ref = useRef(null);
  const visible = useOnScreen(ref);
  const [paused, setPaused] = useState(false);
  const moving = motion === 'full';
  const copies = moving ? Math.max(1, Math.ceil(12 / tools.length)) : 1;
  const run = (hidden) => (
    <ul aria-hidden={hidden || undefined}>
      {Array.from({ length: copies }, (_, copy) => tools.map((tool) => (
        <li key={`${copy}${tool.name}`} className="tool-pill" aria-hidden={copy > 0 || undefined}><ToolMark tool={tool} />{tool.name}</li>
      )))}
    </ul>
  );
  return (
    <div ref={ref} className="marquee tool-strip" data-moving={moving || undefined} data-paused={paused || !visible || undefined} style={{ '--speed': `${tools.length * copies * 3}s` }}>
      <div className="marquee-track">{run(false)}{moving && run(true)}</div>
      {moving && <button type="button" className="marquee-toggle" aria-pressed={paused} onClick={() => setPaused(!paused)}><span className="sr-only">{paused ? text.resume : text.pause}</span><i aria-hidden="true" /></button>}
    </div>
  );
};

/** Cards fly onto a cutting mat while a tape measure is pulled out below them. */
const Mat = ({ data, tools }) => {
  const ref = useRef(null);
  const reading = useRef(null);
  const motion = useMotion();
  const [open, setOpen] = useState('');
  const scene = motion === 'full';
  useScrollProgress(ref, {
    mode: 'enter',
    enabled: scene,
    onChange: (p) => {
      if (reading.current) reading.current.textContent = (p * 24.1).toFixed(1);
    },
  });
  const groups = Object.entries(Object.groupBy(tools, (tool) => tool.category || data.otherCategory));
  let order = -1;
  return (
    <div ref={ref} className="mat" data-scene={scene || undefined} style={{ '--mat': data.matColor || undefined, '--tape': data.tapeColor || undefined, '--n': tools.length }}>
      <span className="ruler top" aria-hidden="true" />
      <span className="ruler left" aria-hidden="true" />
      <div className="mat-groups">
        {groups.map(([category, list]) => (
          <section key={category}>
            {category && <ItemTitle className="tape-label">{category}</ItemTitle>}
            <ul>
              {list.map((tool) => {
                order += 1;
                return (
                  <li key={tool.name} style={{ '--i': order, '--from-x': `${[-160, 220, -260, 180][order % 4]}px`, '--angle': tiltOf(order) }}>
                    <div className="mat-card" data-open={open === tool.name || undefined}>
                      {tool.note ? (
                        <button type="button" aria-expanded={open === tool.name} onClick={() => setOpen(open === tool.name ? '' : tool.name)}><ToolMark tool={tool} /><span>{tool.name}</span></button>
                      ) : (
                        <p><ToolMark tool={tool} /><span>{tool.name}</span></p>
                      )}
                      {tool.note && <p className="mat-note">{tool.note}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <div className="tape" aria-hidden="true"><span className="tape-blade" /><span className="tape-case"><i /></span></div>
      <div className="mat-print">
        {(data.measureLabel || data.measureUnit) && <span aria-hidden="true">{data.measureLabel} <span ref={reading}>24.1</span> {data.measureUnit}</span>}
        {data.matLabel && <span>{data.matLabel}</span>}
      </div>
    </div>
  );
};

export const Tools = ({ entry }) => {
  const { tools } = useSite().profile;
  const { data, variant } = entry;
  if (!tools.length) return null;
  return (
    <Section entry={entry} className="tools">
      <div className="wrap">
        <SectionHead data={data}>{data.updated && <p className="small soft">{data.updated}</p>}</SectionHead>
        {variant !== 'mat' && <ToolStrip tools={tools} />}
        {variant !== 'strip' && <Mat data={data} tools={tools} />}
      </div>
    </Section>
  );
};

export const Experience = ({ entry }) => {
  const { data, variant } = entry;
  const { profile } = useSite();
  const ref = useRef(null);
  const code = useRef(null);
  const motion = useMotion();
  const credits = variant === 'credits';
  useScrollProgress(ref, {
    enabled: credits && motion === 'full',
    onChange: (p) => {
      const frames = Math.round(p * 24 * 92);
      const pad = (value) => String(value).padStart(2, '0');
      if (code.current) code.current.textContent = `00:${pad(Math.floor(frames / 1440))}:${pad(Math.floor(frames / 24) % 60)}:${pad(frames % 24)}`;
    },
  });
  const groups = [
    data.showExperience && [data.experienceTitle, profile.experience.map((job) => ({ title: job.title, place: job.organization, when: job.period, text: job.description, logo: job.logo }))],
    data.showEducation && [data.educationTitle, profile.education.map((item) => ({ title: item.degree, place: [item.institution, item.location].filter(Boolean).join(', '), when: item.period }))],
    data.showCertifications && [data.certificationsTitle, profile.certifications.map((item) => ({ title: item.title, place: item.issuer, href: item.url }))],
    data.showAwards && [data.awardsTitle, profile.awards.map((item) => ({ title: item.title, place: item.issuer, when: item.year }))],
  ].filter((group) => group && group[1].length);
  if (!groups.length) return null;

  return (
    <Section entry={entry} className={`experience experience-${variant}`}>
      <div className="wrap" ref={ref}>
        <div className="viewfinder">
          {credits && (
            <>
              <i className="corner tl" /><i className="corner tr" /><i className="corner bl" /><i className="corner br" />
              <div className="frame-row small" aria-hidden="true"><span>{data.frameTopLeft}</span><span>{data.frameTopRight}</span></div>
            </>
          )}
          <SectionHead data={data} start={!credits}>{profile.aboutQuote && <p className="accent-text about-quote">{profile.aboutQuote}</p>}</SectionHead>
          {groups.map(([title, rows]) => (
            <div key={title} className="credit-group">
              {title && <ItemTitle className="title">{title}</ItemTitle>}
              <ul>
                {rows.map((row, index) => (
                  <li key={index}>
                    <div className="credit-main">
                      {row.logo?.url && <Picture image={row.logo} sizes="40px" alt="" className="credit-logo" />}
                      <p className="credit-title">{row.href ? <SmartLink href={row.href} className="text-link">{row.title}</SmartLink> : row.title}</p>
                    </div>
                    <div className="credit-side">
                      {row.place && <p>{row.place}</p>}
                      {row.when && <p className="soft small">{row.when}</p>}
                      {row.text && <p className="soft small"><Inline text={row.text} /></p>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {credits && (data.closingLead || data.closingName) && (
            <div className="credit-closing">
              {data.closingLead && <p className="soft">{data.closingLead}</p>}
              {data.closingName && <p className="heading glow-name">{data.closingName}</p>}
              {data.closingNote && <p className="soft">{data.closingNote}</p>}
            </div>
          )}
          <Buttons items={data.buttons} center={credits} />
          {credits && <div className="frame-row small" aria-hidden="true"><span>{data.frameBottomLeft}</span><span className="timecode">{data.timecodeLabel} <span ref={code}>00:00:00:00</span></span></div>}
        </div>
      </div>
    </Section>
  );
};
