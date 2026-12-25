// Testimonials, questions, call to action and the contact form section.
import { useEffect, useId, useRef, useState } from 'react';
import { Buttons } from '../components/Button';
import ContactForm, { ContactDetails } from '../components/ContactForm';
import { Pin } from '../components/Decor';
import Icon from '../components/Icon';
import Picture from '../components/Picture';
import SmartLink from '../components/SmartLink';
import { Inline, RichText } from '../components/Text';
import { useMediaQuery, useMotion } from '../lib/motion';
import { useSite } from '../lib/siteStore';
import { Stars } from './intro';
import Section, { ItemTitle, SectionHead } from './Section';
import { tiltOf } from './place';

const Review = ({ item, index }) => (
  <li className="card review" style={{ '--angle': tiltOf(index) }}>
    <Pin />
    <figure>
      <figcaption>
        {item.photo.url && <span className="avatar"><Picture image={item.photo} sizes="52px" alt="" /></span>}
        <span><strong>{item.name}</strong>{item.role && <span className="small soft">{item.role}</span>}</span>
      </figcaption>
      <blockquote>
        {item.headline && <p className="title">{item.headline}</p>}
        <Stars rating={item.rating} label={item.ratingLabel} />
        {(item.logo.url || item.company) && <p className="review-company">{item.logo.url ? <Picture image={item.logo} sizes="120px" alt={item.logo.alt || item.company} /> : item.company}</p>}
        <p className="small"><Inline text={item.quote} /></p>
      </blockquote>
      {item.href && item.hrefLabel && <SmartLink href={item.href} className="text-link small">{item.hrefLabel}</SmartLink>}
    </figure>
    <span className="fan-fold" aria-hidden="true" />
  </li>
);

export const Testimonials = ({ entry }) => {
  const { data, variant } = entry;
  const { testimonials } = useSite();
  const items = data.limit > 0 ? testimonials.slice(0, data.limit) : testimonials;
  if (!items.length) return null;
  return (
    <Section entry={entry} className={`reviews reviews-${variant}`}>
      <div className="wrap">
        <SectionHead data={data} />
        <ul className={`review-list count-${Math.min(items.length, 4)}`}>{items.map((item, index) => <Review key={item.id} item={item} index={index} />)}</ul>
      </div>
    </Section>
  );
};

const Question = ({ item, open, onToggle, index }) => {
  const id = useId();
  return (
    <li className={`faq fill c-${item.color}`} data-open={open || undefined} style={{ '--angle': tiltOf(index) }}>
      <ItemTitle>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle}><span className="title">{item.question}</span><Icon name="plus" /></button>
      </ItemTitle>
      <div id={id} className="faq-answer" inert={!open}><div><RichText text={item.answer} level={4} /></div></div>
    </li>
  );
};

export const Faqs = ({ entry }) => {
  const { data, variant } = entry;
  const { faqs } = useSite();
  const [open, setOpen] = useState(() => (data.openFirst ? faqs[0]?.id : null));
  if (!faqs.length) return null;
  const scattered = variant === 'scattered' && faqs.length <= 7;
  return (
    <Section entry={entry} className={`faqs ${scattered ? 'faqs-scattered' : 'faqs-list'}`}>
      <div className="wrap">
        <SectionHead data={data} />
        <ul className="faq-items">
          {faqs.map((item, index) => <Question key={item.id} item={item} index={index} open={open === item.id} onToggle={() => setOpen(open === item.id ? null : item.id)} />)}
        </ul>
      </div>
    </Section>
  );
};

/** A faint grid whose lines bend toward the pointer and light up around it. */
const BendingGrid = () => {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas.getContext('2d');
    const panel = canvas.parentElement;
    const pointer = { x: -999, y: -999, power: 0, goal: 0 };
    const CELL = 44;
    let frame = 0;
    let width = 0;
    let height = 0;

    const bend = (x, y) => {
      const dx = x - pointer.x;
      const dy = y - pointer.y;
      const pull = pointer.power * Math.exp(-(dx * dx + dy * dy) / 16000);
      return [x - dx * pull * 0.38, y - dy * pull * 0.38, pull];
    };
    const draw = () => {
      context.clearRect(0, 0, width, height);
      context.lineWidth = 1;
      const line = (from, to) => {
        for (let step = 0; step < 1; step += 0.02) {
          const at = (t) => bend(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t);
          const [x1, y1, pull] = at(step);
          const [x2, y2] = at(step + 0.02);
          context.strokeStyle = `rgba(255,255,255,${0.13 + pull * 0.6})`;
          context.beginPath();
          context.moveTo(x1, y1);
          context.lineTo(x2, y2);
          context.stroke();
        }
      };
      for (let x = CELL / 2; x < width; x += CELL) line([x, 0], [x, height]);
      for (let y = CELL / 2; y < height; y += CELL) line([0, y], [width, y]);
    };
    const tick = () => {
      pointer.power += (pointer.goal - pointer.power) * 0.14;
      draw();
      frame = Math.abs(pointer.goal - pointer.power) > 0.01 ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { frame ||= requestAnimationFrame(tick); };
    const resize = new ResizeObserver(() => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = panel.clientWidth;
      height = panel.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    });
    const move = (event) => {
      const box = panel.getBoundingClientRect();
      Object.assign(pointer, { x: event.clientX - box.left, y: event.clientY - box.top, goal: 1 });
      wake();
    };
    const leave = () => { pointer.goal = 0; wake(); };
    resize.observe(panel);
    panel.addEventListener('pointermove', move);
    panel.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      panel.removeEventListener('pointermove', move);
      panel.removeEventListener('pointerleave', leave);
    };
  }, []);
  return <canvas ref={ref} className="cta-canvas" aria-hidden="true" />;
};

export const Cta = ({ entry }) => {
  const { data } = entry;
  const motion = useMotion();
  const precise = useMediaQuery('(hover: hover) and (pointer: fine)');
  return (
    <Section entry={entry} className="cta">
      <div className="wrap">
        <div className="cta-panel tone-light" style={{ '--panel': data.panelColor || undefined }}>
          {data.gridEffect && motion !== 'off' && precise ? <BendingGrid /> : <span className="cta-grid" aria-hidden="true" />}
          <SectionHead data={data}><Buttons items={data.buttons} center /></SectionHead>
        </div>
      </div>
    </Section>
  );
};

export const Contact = ({ entry }) => (
  <Section entry={entry} className="contact-section">
    <div className="wrap">
      <SectionHead data={entry.data} />
      <div className="card contact-body"><ContactDetails /><ContactForm /></div>
    </div>
  </Section>
);
