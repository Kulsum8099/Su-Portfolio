// Project showcases: tilted windows, orbit, stacked cards, grid, and one
// featured project as a contact sheet.
import { use, useEffect, useMemo, useRef, useState } from 'react';
import { Buttons } from '../components/Button';
import { Clip } from '../components/Decor';
import Icon from '../components/Icon';
import Lightbox from '../components/Lightbox';
import Picture from '../components/Picture';
import SmartLink from '../components/SmartLink';
import { Inline } from '../components/Text';
import { useMediaQuery, useMotion, useScrollProgress } from '../lib/motion';
import { useSite, useText } from '../lib/siteStore';
import Section, { ItemTitle, SectionHead } from './Section';
import { PlaceContext, tiltOf } from './place';

const CLIPS = ['#3b4fe0', '#e8553f', '#d9b21c', '#9fcb1a', '#3b4fe0'];
const metaOf = (project) => (project.cardTags.length ? project.cardTags : [project.category, project.technologies[0], project.year]).filter(Boolean);

/** Shows the preview images one after another while the card is pointed at or focused. */
export const ProjectCard = ({ project, index = 0, label, sizes = '(min-width: 1000px) 30vw, (min-width: 640px) 45vw, 92vw' }) => {
  const [preview, setPreview] = useState(-1);
  const motion = useMotion();
  const images = project.previews.map((row) => row.image);
  useEffect(() => {
    if (preview < 0 || images.length < 2 || motion === 'off') return;
    const timer = setInterval(() => setPreview((value) => (value + 1) % images.length), 1400);
    return () => clearInterval(timer);
  }, [preview, images.length, motion]);
  const on = () => images.length && setPreview(0);
  const off = () => setPreview(-1);
  return (
    <SmartLink
      href={`/projects/${project.slug}`}
      className="window-card"
      style={{ '--angle': tiltOf(index) }}
      onPointerEnter={(event) => event.pointerType === 'mouse' && on()}
      onPointerLeave={off}
      onFocus={on}
      onBlur={off}
    >
      <Clip color={CLIPS[index % CLIPS.length]} />
      <span className="window-dots" aria-hidden="true"><i /><i /><i /></span>
      <span className={`window-image fill c-${project.accent}`}>
        <Picture image={project.coverImage} sizes={sizes} />
        {preview >= 0 && <Picture key={preview} image={images[preview]} sizes={sizes} alt="" className="window-preview" />}
        <span className="window-over">
          {project.summary && <span className="small">{project.summary}</span>}
          {project.role && <span className="small"><strong>{project.role}</strong></span>}
          {label && <span className="window-more">{label}<Icon name="arrow-right" /></span>}
        </span>
      </span>
      <span className="window-foot">
        <span className="title">{project.title}</span>
        <span className="window-meta">{metaOf(project).map((item) => <span key={item}>{item}</span>)}</span>
      </span>
    </SmartLink>
  );
};

const Windows = ({ projects, data }) => (
  <ul className={`windows count-${Math.min(projects.length, 6)}`}>
    {projects.map((project, index) => <li key={project.id}><ProjectCard project={project} index={index} label={data.cardLabel} /></li>)}
  </ul>
);

const Grid = ({ projects, data }) => {
  const { index: place } = use(PlaceContext);
  return (
    <ul className="project-grid">
      {projects.map((project, index) => (
        <li key={project.id}>
          <SmartLink href={`/projects/${project.slug}`} className="grid-card">
            <span className={`fill c-${project.accent}`}><Picture image={project.coverImage} sizes="(min-width: 1000px) 31vw, (min-width: 640px) 46vw, 92vw" priority={place === 0 && index === 0} /></span>
            <span className="title">{project.title}</span>
            {project.summary && <span className="small soft">{project.summary}</span>}
            <span className="tags">{metaOf(project).map((item) => <span key={item} className="tag">{item}</span>)}</span>
            {data.cardLabel && <span className="window-more">{data.cardLabel}<Icon name="arrow-right" /></span>}
          </SmartLink>
        </li>
      ))}
    </ul>
  );
};

const Stack = ({ projects, data }) => (
  <ul className="stack">
    {projects.map((project, index) => (
      <li key={project.id} style={{ '--i': index }}>
        <SmartLink href={`/projects/${project.slug}`} className={`stack-card fill c-${project.accent}`}>
          <Picture image={project.coverImage} sizes="(min-width: 1100px) 1000px, 94vw" />
          <span className="stack-bar">
            <span className="stack-text">
              <span className="small">{metaOf(project).join(', ')}</span>
              <span className="title">{project.title}</span>
              {project.summary && <span className="small stack-summary">{project.summary}</span>}
              {data.cardLabel && <span className="sr-only">{data.cardLabel}</span>}
            </span>
            <span className="stack-arrow"><Icon name="arrow-up-right" /></span>
          </span>
        </SmartLink>
      </li>
    ))}
  </ul>
);

/** Cards circle the title, then settle into a grid. Needs five or more to look full. */
const Orbit = ({ projects, data }) => {
  const scene = useRef(null);
  const stage = useRef(null);
  const place = (p) => {
    const box = stage.current;
    if (!box) return;
    const cards = [...box.querySelectorAll('.orbit-card')];
    const { offsetWidth: width, offsetHeight: height } = box;
    const columns = 3;
    const rows = Math.ceil(cards.length / columns);
    const cell = Math.min((width - 40) / columns, ((height - 40) / rows) * 1.4);
    const settle = Math.min(1, Math.max(0, (p - 0.62) / 0.26));
    const ease = settle * settle * (3 - 2 * settle);
    box.style.setProperty('--settle', ease.toFixed(3));
    cards.forEach((card, index) => {
      const angle = (index / cards.length) * Math.PI * 2 + p * Math.PI * 2.4;
      const depth = Math.cos(angle);
      const orbit = { x: Math.sin(angle) * width * 0.34, y: depth * height * 0.12, scale: 0.62 + (depth + 1) * 0.26, turn: Math.sin(angle) * -28 };
      const grid = {
        x: ((index % columns) - (columns - 1) / 2) * cell,
        y: (Math.floor(index / columns) - (rows - 1) / 2) * (cell / 1.4),
        scale: (cell - 20) / card.offsetWidth,
        turn: 0,
      };
      const mix = (key) => orbit[key] + (grid[key] - orbit[key]) * ease;
      card.style.transform = `translate(-50%, -50%) translate3d(${mix('x')}px, ${mix('y')}px, 0) rotateY(${mix('turn')}deg) scale(${mix('scale')})`;
      card.style.zIndex = String(Math.round((depth + 1) * 50));
    });
  };
  useScrollProgress(scene, { mode: 'pin', onChange: place });
  useEffect(() => {
    const refresh = () => place(Number(scene.current?.style.getPropertyValue('--p') || 0));
    refresh();
    window.addEventListener('resize', refresh);
    return () => window.removeEventListener('resize', refresh);
  });
  return (
    <div ref={scene} className="orbit">
      <div ref={stage} className="orbit-stage">
        {data.orbitWords.length > 0 && <p className="orbit-words" aria-hidden="true">{data.orbitWords.map((word) => <span key={word}>{word}</span>)}</p>}
        <ul>
          {projects.map((project) => (
            <li key={project.id} className="orbit-card">
              <SmartLink href={`/projects/${project.slug}`} className={`fill c-${project.accent}`}>
                <Picture image={project.coverImage} sizes="(min-width: 1000px) 30vw, 60vw" />
                <span className="orbit-name title">{project.title}</span>
              </SmartLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export const Projects = ({ entry }) => {
  const { data, variant } = entry;
  const { projects: all } = useSite();
  const text = useText();
  const motion = useMotion();
  const wide = useMediaQuery('(min-width: 900px) and (min-height: 560px)');
  const [filter, setFilter] = useState('');
  const chosen = useMemo(() => {
    const list = {
      featured: () => all.filter((project) => project.featured),
      chosen: () => data.chosen.map((id) => all.find((project) => project.id === id)).filter(Boolean),
      all: () => all,
    }[data.source]();
    return data.limit > 0 ? list.slice(0, data.limit) : list;
  }, [all, data.source, data.chosen, data.limit]);

  const categories = [...new Set(chosen.map((project) => project.category).filter(Boolean))];
  const current = categories.includes(filter) ? filter : '';
  const projects = current ? chosen.filter((project) => project.category === current) : chosen;
  const orbit = variant === 'carousel' && projects.length >= 5 && wide && motion === 'full';
  const Layout = orbit ? Orbit : ({ stack: Stack, grid: Grid }[variant] ?? Windows);

  return (
    <Section entry={entry} className={`projects projects-${variant}`}>
      <div className="wrap">
        <SectionHead data={data}>
          {data.showFilters && categories.length > 1 && (
            <div className="filters" role="group" aria-label={text.filterName}>
              {['', ...categories].map((category) => (
                <button key={category} type="button" aria-pressed={category === current} onClick={() => setFilter(category)}>{category || text.allFilter}</button>
              ))}
            </div>
          )}
        </SectionHead>
        {projects.length > 0 ? <Layout projects={projects} data={data} /> : <p className="empty-note">{text.noProjects}</p>}
        <Buttons items={data.buttons} center />
      </div>
    </Section>
  );
};

/** Film strip: small frames with sprocket holes, some circled in red pencil. */
export const FilmFrames = ({ images, active, onPick, label }) => (
  <ul className="film">
    {images.map(({ image, marked, caption }, index) => (
      <li key={index}>
        <button type="button" onClick={() => onPick(index)} aria-label={`${label}: ${image.alt || caption || index + 1}`} aria-pressed={active === undefined ? undefined : index === active}>
          <Picture image={image} sizes="220px" alt="" />
          {marked && <svg className="film-circle" viewBox="0 0 120 90" fill="none" preserveAspectRatio="none" aria-hidden="true"><path d="M70 6C28 2 4 22 6 48s34 38 66 35 46-24 42-46S82 6 48 12" stroke="#e5322d" strokeWidth="3.500" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>}
        </button>
      </li>
    ))}
  </ul>
);

export const FeaturedProject = ({ entry }) => {
  const { data } = entry;
  const { projects } = useSite();
  const text = useText();
  const [frame, setFrame] = useState(0);
  const [open, setOpen] = useState(null);
  const project = projects.find((item) => item.id === data.project) ?? projects.find((item) => item.featured) ?? projects[0];
  if (!project) return null;
  const frames = data.frames.length ? data.frames : [{ image: project.coverImage, marked: true }, ...project.previews].filter((item) => item.image.url);
  const current = frames[frame] ?? frames[0];
  const highlight = data.highlight || project.highlight;
  return (
    <Section entry={entry} className="featured">
      <div className="wrap">
        <SectionHead data={data} start />
        <div className="featured-grid">
          {frames.length > 0 && (
            <div className="contact-sheet">
              <FilmFrames images={frames} active={frame} onPick={(index) => { setFrame(index); setOpen(index); }} label={text.enlarge} />
              {data.prompt && <p className="small">{data.prompt}</p>}
            </div>
          )}
          <div className="featured-main">
            {current && (
              <button type="button" className="featured-frame" onClick={() => setOpen(frame)} aria-label={`${text.enlarge}: ${current.image.alt || project.title}`}>
                <Picture key={current.image.url} image={current.image} sizes="(min-width: 900px) 56vw, 92vw" alt="" />
              </button>
            )}
            <div className="featured-info">
              <div>
                <ItemTitle className="title featured-title">{project.title}</ItemTitle>
                <p className="soft">{metaOf(project).join(', ')}</p>
                {project.summary && <p className="soft"><Inline text={project.summary} /></p>}
              </div>
              <div className="featured-side">
                {project.role && <p>{data.roleLabel && <span className="small soft">{data.roleLabel}</span>}<strong>{project.role}</strong></p>}
                {highlight && <p className="featured-note">{highlight}</p>}
                {data.openLabel && <SmartLink href={`/projects/${project.slug}`} className="button primary">{data.openLabel}<Icon name="arrow-up-right" /></SmartLink>}
              </div>
            </div>
          </div>
        </div>
      </div>
      <Lightbox images={frames} index={open} onClose={() => setOpen(null)} onChange={setOpen} />
    </Section>
  );
};

