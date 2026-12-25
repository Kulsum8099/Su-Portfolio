import { use, useEffect, useRef, useState } from 'react';
import { Buttons } from '../components/Button';
import CompareSlider from '../components/CompareSlider';
import { Sticker } from '../components/Decor';
import { Socials } from '../components/Footer';
import Icon from '../components/Icon';
import Picture from '../components/Picture';
import SmartLink from '../components/SmartLink';
import { Inline } from '../components/Text';
import { useMotion } from '../lib/motion';
import { useSite } from '../lib/siteStore';
import Section, { Heading } from './Section';
import { PlaceContext } from './place';
import './hero.css';


/** Swaps between words every few seconds; all of them are there for screen readers. */
function useRotation(length, seconds) {
  const motion = useMotion();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (length < 2 || motion === 'off') return;
    const timer = setInterval(() => !document.hidden && setIndex((value) => (value + 1) % length), seconds * 1000);
    return () => clearInterval(timer);
  }, [length, motion, seconds]);
  return length ? index % length : 0;
}

const Phrases = ({ lead, phrases }) => {
  const index = useRotation(phrases.length, 2.6);
  if (!lead && !phrases.length) return null;
  return (
    <p className="hero-phrase lead">
      {lead}{' '}
      {phrases.length > 0 && (
        <span className="hero-phrases">
          {phrases.map((phrase, item) => (
            <span key={phrase} className="accent-text" data-on={item === index}>{phrase}{item < phrases.length - 1 && <span className="sr-only">, </span>}</span>
          ))}
        </span>
      )}
    </p>
  );
};

const NameCard = ({ data }) => {
  const { profile } = useSite();
  if (!data.showAvailability || !(profile.name || profile.availability)) return null;
  return (
    <div className="hero-card glass">
      {data.avatar.url && <span className="avatar"><Picture image={data.avatar} sizes="48px" alt="" /></span>}
      <div>
        {profile.availability && (
          <p className="hero-status">{profile.availabilityOn && <i aria-hidden="true" />}{profile.availability}</p>
        )}
        <p className="hero-name">{[profile.name, profile.role].filter(Boolean).map((part, index) => <span key={index}>{part}</span>)}</p>
      </div>
    </div>
  );
};

/** Glass cards that fan out when pointed at or focused. */
const ProjectFan = ({ label }) => {
  const { projects } = useSite();
  const featured = projects.filter((project) => project.featured).slice(0, 3);
  if (!featured.length) return null;
  return (
    <ul className="fan" style={{ '--count': featured.length }}>
      {featured.map((project, index) => (
        <li key={project.id} style={{ '--i': index }}>
          <SmartLink href={`/projects/${project.slug}`} className="fan-card glass">
            <span className={`fan-image fill c-${project.accent}`}><Picture image={project.coverImage} sizes="96px" alt="" /></span>
            <span className="fan-text">
              <span className="fan-meta"><span>{project.category}</span><span>{project.year}</span></span>
              <strong>{project.title}</strong>
              <span className="fan-more">{label}<Icon name="arrow-right" /></span>
            </span>
          </SmartLink>
        </li>
      ))}
    </ul>
  );
};

const RoundLink = ({ data }) => {
  if (!data.circleText || !data.circleHref) return null;
  return (
    <SmartLink href={data.circleHref} className="circle-link" aria-label={data.circleText.replace(/•/g, ',')}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs><path id="circle-path" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" /></defs>
        <text><textPath href="#circle-path" textLength="284" lengthAdjust="spacing">{data.circleText}</textPath></text>
      </svg>
      <span className="circle-dot"><Icon name="arrow-up-right" /></span>
    </SmartLink>
  );
};

const Landscape = ({ entry }) => {
  const { data } = entry;
  const { index } = use(PlaceContext);
  const Tag = index === 0 ? 'h1' : 'h2';
  const lines = data.heading.split('\n').filter(Boolean);
  return (
    <Section entry={entry} className="hero hero-landscape is-hero">
      <div className="wrap hero-grid">
        <NameCard data={data} />
        <div className="hero-center">
          <Tag className="heading hero-heading">
            {lines.map((line, row) => (
              <span key={row} className="line" data-shift={row % 3 === 2 || undefined}><Inline text={line} />{row < lines.length - 1 && ' '}</span>
            ))}
          </Tag>
          {data.chips.length > 0 && (
            <div className="hero-chips">{data.chips.map((chip, item) => <Sticker key={item} {...chip} className={`hero-chip-${item + 1}`} />)}</div>
          )}
          <Phrases lead={data.phraseLead} phrases={data.phrases} />
          <Buttons items={data.buttons} />
        </div>
        {data.tagline && <p className="hero-tagline kicker lead"><Inline text={data.tagline} /></p>}
        {data.showProjects && <ProjectFan label={data.projectsLabel} />}
      </div>
    </Section>
  );
};

const Portrait = ({ entry }) => {
  const { data } = entry;
  const { profile } = useSite();
  return (
    <Section entry={entry} className="hero hero-portrait is-hero">
      {data.backgroundWords.length > 0 && (
        <div className="hero-words" aria-hidden="true">
          <span>{`${data.backgroundWords.join(' • ')} • `.repeat(4)}</span>
          <span>{`${data.backgroundWords.join(' • ')} • `.repeat(4)}</span>
        </div>
      )}
      <div className="wrap portrait-grid">
        <div className="portrait-copy">
          <NameCard data={data} />
          <Heading text={data.heading} className="hero-heading" />
          <Phrases lead={data.phraseLead} phrases={data.phrases} />
          {data.description && <p className="soft"><Inline text={data.description} /></p>}
          <Buttons items={data.buttons} />
          {data.showSocials && <Socials />}
        </div>
        <div className="portrait-figure">
          <Picture image={data.portrait} sizes="(min-width: 900px) 42vw, 86vw" priority />
          {data.chips.map((chip, index) => <Sticker key={index} {...chip} className={`portrait-chip-${index + 1}`} />)}
        </div>
        <div className="portrait-side">
          {data.tagline && <p className="lead"><Inline text={data.tagline} /></p>}
          {data.showTools && profile.tools.length > 0 && (
            <ul className="tool-tiles">
              {profile.tools.slice(0, 6).map((tool) => (
                <li key={tool.name} title={tool.name}>
                  {tool.icon ? <Icon name={tool.icon} label={tool.name} /> : <><span aria-hidden="true">{tool.abbr || tool.name.slice(0, 2)}</span><span className="sr-only">{tool.name}</span></>}
                </li>
              ))}
            </ul>
          )}
          <RoundLink data={data} />
          {data.scrollLabel && <p className="scroll-cue small">{data.scrollLabel}<Icon name="arrow-down" /></p>}
        </div>
      </div>
    </Section>
  );
};

const Compare = ({ entry }) => {
  const { data } = entry;
  const word = useRotation(data.backgroundWords.length, 3.2);
  const ref = useRef(null);
  return (
    <Section entry={entry} ref={ref} className="hero hero-compare is-hero">
      {data.backgroundWords.length > 0 && (
        <div className="giant-words" aria-hidden="true" style={{ '--longest': Math.max(...data.backgroundWords.map((item) => item.length)) }}>
          {data.backgroundWords.map((item, index) => <span key={item} data-on={index === word}>{item}</span>)}
        </div>
      )}
      <div className="wrap compare-grid">
        <div className="compare-copy">
          <NameCard data={data} />
          <Heading text={data.heading} />
          <Phrases lead={data.phraseLead} phrases={data.phrases} />
          {data.description && <p className="soft"><Inline text={data.description} /></p>}
          {data.roles.length > 0 && <ul className="tags">{data.roles.map((role) => <li key={role} className="tag">{role}</li>)}</ul>}
          <Buttons items={data.buttons} />
        </div>
        <CompareSlider {...data.compare} sizes="(min-width: 900px) 46vw, 92vw" priority />
        <div className="compare-side">
          {data.scrollLabel && <p className="scroll-cue small">{data.scrollLabel}<Icon name="arrow-down" /></p>}
          <RoundLink data={data} />
          {data.showSocials && <Socials />}
          {data.tagline && <p className="small soft"><Inline text={data.tagline} /></p>}
        </div>
      </div>
      {data.chips.length > 0 && <div className="wrap hero-chips">{data.chips.map((chip, index) => <Sticker key={index} {...chip} />)}</div>}
    </Section>
  );
};

const VARIANTS = { landscape: Landscape, portrait: Portrait, compare: Compare };
const Hero = ({ entry }) => {
  const Variant = VARIANTS[entry.variant] ?? Landscape;
  return <Variant entry={entry} />;
};

export default Hero;
