// Social proof, role words, about, statement, moving strip and skills.
import { useRef, useState } from 'react';
import { Buttons } from '../components/Button';
import { Label, Laurel, Pin } from '../components/Decor';
import Icon from '../components/Icon';
import Picture from '../components/Picture';
import { Inline } from '../components/Text';
import { useMotion, useOnScreen, useScrollProgress } from '../lib/motion';
import { useSite, useText } from '../lib/siteStore';
import Section, { Heading, SectionHead } from './Section';
import { tiltOf } from './place';

export const Stars = ({ rating, label }) =>
  rating > 0 ? (
    <p className="stars">
      {label && <span className="sr-only">{label}</span>}
      {Array.from({ length: rating }, (_, index) => <Icon key={index} name="star" />)}
    </p>
  ) : null;

export const SocialProof = ({ entry }) => {
  const { data } = entry;
  return (
    <Section entry={entry}>
      <div className="wrap proof">
        {data.laurels && <Laurel />}
        <div className="proof-body">
          {data.avatars.length > 0 && (
            <ul className="avatars">
              {data.avatars.map(({ image }, index) => <li key={index} className="avatar"><Picture image={image} sizes="56px" /></li>)}
            </ul>
          )}
          <Stars rating={data.rating} label={data.ratingLabel} />
          <Heading text={data.heading} />
          {data.intro && <p className="lead soft"><Inline text={data.intro} /></p>}
        </div>
        {data.laurels && <Laurel flip />}
      </div>
    </Section>
  );
};

const RoleWord = ({ word }) => {
  const ref = useRef(null);
  const motion = useMotion();
  useScrollProgress(ref, { enabled: motion === 'full' });
  return <li ref={ref}><span>{word}</span></li>;
};

export const RoleWords = ({ entry }) => {
  const { words, wordColor } = entry.data;
  if (!words.length) return null;
  const longest = Math.max(...words.map((word) => word.length));
  return (
    <Section entry={entry} className="roles">
      <ul className="wrap role-words" style={{ '--word-color': wordColor || undefined, '--longest': longest }}>
        {words.map((word) => <RoleWord key={word} word={word} />)}
      </ul>
    </Section>
  );
};

/** Words that darken one after another as the text scrolls up the screen. */
const Reveal = ({ text, className, Tag = 'p' }) => {
  const ref = useRef(null);
  const motion = useMotion();
  useScrollProgress(ref, { mode: 'enter', enabled: motion === 'full' });
  if (!text) return null;
  const words = text.split(/(\s+)/);
  const count = words.filter((word) => word.trim()).length;
  return (
    <Tag ref={ref} className={`reveal ${className}`} style={{ '--n': count }}>
      {words.map((word, key) => {
        if (!word.trim()) return word.includes('\n') ? <br key={key} /> : ' ';
        // Words and the spaces between them alternate.
        return <span key={key} style={{ '--i': Math.floor(key / 2) }}><Inline text={word} /></span>;
      })}
    </Tag>
  );
};

const StatCard = ({ stat, index }) => (
  <li className="card stat" style={{ '--angle': tiltOf(index) }}>
    <Pin />
    <span className={`fold c-${stat.color}`} aria-hidden="true" />
    <p className="stat-value">{stat.value}</p>
    <p className="title">{stat.label}</p>
    {stat.text && <p className="small soft"><Inline text={stat.text} /></p>}
  </li>
);

export const About = ({ entry }) => {
  const { data, variant } = entry;
  const stats = data.stats.length > 0 && (
    <ul className={`stats count-${Math.min(data.stats.length, 6)}`}>{data.stats.map((stat, index) => <StatCard key={index} stat={stat} index={index} />)}</ul>
  );
  const story = (data.greeting || data.body) && (
    <div className="about-story">
      {data.greeting && (
        <p className="title greeting">
          {data.greetingAvatar.url && <span className="avatar"><Picture image={data.greetingAvatar} sizes="64px" alt="" /></span>}
          <Inline text={data.greeting} />
        </p>
      )}
      <Reveal text={data.body} className="lead" />
    </div>
  );
  return (
    <Section entry={entry} className={`about about-${variant}`}>
      <div className="wrap">
        {variant === 'portrait' ? (
          <div className="about-split">
            {data.portrait.url && <div className="about-photo card"><Pin /><Picture image={data.portrait} sizes="(min-width: 900px) 38vw, 90vw" /></div>}
            <div><SectionHead data={data} start />{story}<Buttons items={data.buttons} />{stats}</div>
          </div>
        ) : (
          <>
            <SectionHead data={data}><Buttons items={data.buttons} center /></SectionHead>
            {stats}
            {story}
          </>
        )}
      </div>
    </Section>
  );
};

export const Statement = ({ entry }) => {
  const { data } = entry;
  const ref = useRef(null);
  const motion = useMotion();
  const scene = motion === 'full' && data.images.length > 0;
  useScrollProgress(ref, { mode: 'pin', enabled: scene });
  const words = data.statement.split(/\s+/);
  return (
    <Section entry={entry} className="statement" style={{ '--images': data.images.length }}>
      <div ref={ref} className={`wrap ${scene ? 'statement-scene' : 'statement-still'}`} style={{ '--n': words.length }}>
        <div className="statement-text">
          <Label chip={data.chip} />
          <p className="statement-words">
            {words.map((word, index) => <span key={index}><span style={{ '--i': index }}><Inline text={word} /></span> </span>)}
          </p>
          {data.attribution && <p className="soft">{data.attribution}</p>}
        </div>
        {data.images.length > 0 && (
          <ul className="statement-images">
            {data.images.map(({ image, size, side }, index) => (
              <li key={index} className={`size-${size} side-${side}`}><Picture image={image} sizes={size === 'wide' ? '92vw' : '(min-width: 900px) 36vw, 60vw'} /></li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  );
};

export const Marquee = ({ entry }) => {
  const { phrases, dotColor, speed } = entry.data;
  const text = useText();
  const motion = useMotion();
  const ref = useRef(null);
  const visible = useOnScreen(ref);
  const [paused, setPaused] = useState(false);
  if (!phrases.length) return null;
  const moving = motion === 'full';
  // Enough copies to fill a wide screen twice, so the loop has no gap.
  const copies = Math.max(2, Math.ceil(60 / phrases.join(' ').length));
  const run = (hidden) => (
    <ul aria-hidden={hidden || undefined}>
      {Array.from({ length: hidden || moving ? copies : 1 }, (_, copy) =>
        phrases.map((phrase) => <li key={`${copy}${phrase}`} aria-hidden={copy > 0 || undefined}><i className={`fill c-${dotColor}`} />{phrase}</li>),
      )}
    </ul>
  );
  return (
    <Section entry={entry} className="marquee-section" ref={ref}>
      <div className="wrap">
        <div className="marquee card" data-moving={moving || undefined} data-paused={paused || !visible || undefined} style={{ '--speed': `${speed}s` }}>
          <div className="marquee-track">{run(false)}{moving && run(true)}</div>
          {moving && <button type="button" className="marquee-toggle" aria-pressed={paused} onClick={() => setPaused(!paused)}><span className="sr-only">{paused ? text.resume : text.pause}</span><i aria-hidden="true" /></button>}
        </div>
      </div>
    </Section>
  );
};

export const Skills = ({ entry }) => {
  const { skills } = useSite().profile;
  if (!skills.length) return null;
  const colors = ['pink', 'blue', 'yellow', 'green', 'purple', 'lemon'];
  return (
    <Section entry={entry}>
      <div className="wrap">
        <SectionHead data={entry.data} />
        <ul className="skills">{skills.map((skill, index) => <li key={skill} className={`fill c-${colors[index % colors.length]}`} style={{ '--angle': tiltOf(index) }}>{skill}</li>)}</ul>
      </div>
    </Section>
  );
};
