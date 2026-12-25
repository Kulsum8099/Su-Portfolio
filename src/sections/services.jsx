// Services (three layouts) and the process steps.
import { useEffect, useRef, useState } from 'react';
import { Buttons } from '../components/Button';
import Icon from '../components/Icon';
import Picture from '../components/Picture';
import SmartLink from '../components/SmartLink';
import { Inline, RichText } from '../components/Text';
import { useMotion, useScrollProgress, useSeen } from '../lib/motion';
import { useSite } from '../lib/siteStore';
import Section, { ItemTitle, SectionHead } from './Section';
import { tiltOf } from './place';

const serviceHref = (service) => service.href || `/services#service-${service.id}`;

const Rows = ({ data, services }) => (
  <div className="wrap">
    <SectionHead data={data} />
    <ul className="service-rows">
      {services.map((service) => (
        <li key={service.id}>
          <SmartLink href={serviceHref(service)} className={`service-row fill c-${service.color}`}>
            <span className="service-row-text">
              <span className="title">{service.title}</span>
              <span className="service-more">
                <span>
                  {service.text && <span className="small soft">{service.text}</span>}
                  {service.tags.length > 0 && <span className="tags">{service.tags.map((tag) => <span key={tag} className="tag">{tag}</span>)}</span>}
                </span>
              </span>
            </span>
            {service.image.url && <span className="service-peek" aria-hidden="true"><Picture image={service.image} sizes="200px" alt="" /></span>}
            <span className="service-badge"><Icon name={service.icon} /></span>
          </SmartLink>
        </li>
      ))}
    </ul>
    <Buttons items={data.buttons} center />
  </div>
);

/** A list whose sticky picture takes on the colour of the service being read. */
const Tinted = ({ data, services }) => {
  const [active, setActive] = useState(0);
  const list = useRef(null);
  const { theme } = useSite().settings;

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((item) => item.isIntersecting);
        if (hit) setActive([...list.current.children].indexOf(hit.target));
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    [...list.current.children].forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [services.length]);

  const colorOf = (service) => ({ white: theme.surface, dark: theme.dark })[service.color] ?? theme[service.color];
  const current = services[active] ?? services[0];
  return (
    <div className="wrap">
      <div className="split-head">
        <SectionHead data={data} start />
        <Buttons items={data.buttons} />
      </div>
      <div className="tinted">
        <ol ref={list} className="tinted-list">
          {services.map((service, index) => (
            <li key={service.id} id={`service-${service.id}`} className={`c-${service.color}`} data-active={index === active || undefined} onPointerEnter={(event) => event.pointerType === 'mouse' && setActive(index)}>
              <div className="tinted-title">
                <ItemTitle className="title"><Icon name={service.icon} />{service.title}</ItemTitle>
                {service.href && <SmartLink href={service.href} className="round" aria-label={service.linkLabel || service.title}><Icon name="arrow-up-right" /></SmartLink>}
              </div>
              {service.text && <p className="soft">{service.text}</p>}
              {service.tags.length > 0 && <ul className="tags">{service.tags.map((tag, order) => <li key={tag} className="tag" style={{ '--i': order }}>{tag}</li>)}</ul>}
              <RichText text={service.details} level={4} />
              {service.href && service.linkLabel && <SmartLink href={service.href} className="button plain">{service.linkLabel}</SmartLink>}
            </li>
          ))}
        </ol>
        {(data.image.url || current?.image.url) && (
          <div className="tinted-image" aria-hidden="true">
            <Picture image={data.image.url ? data.image : current.image} sizes="(min-width: 900px) 46vw, 92vw" alt="" />
            {services.map((service, index) => <span key={service.id} className={`tint c-${service.color}`} data-active={index === active || undefined} />)}
            <span className="tint-name">{current?.title}</span>
            {data.showColorCodes && <span className="tint-code"><i style={{ background: colorOf(current) }} />{colorOf(current)}</span>}
          </div>
        )}
      </div>
    </div>
  );
};

const Checklist = ({ data, services }) => (
  <div className="wrap checklist">
    <div className="checklist-side">
      <SectionHead data={data} start />
      {(data.checklistTitle || data.checklist.length > 0) && (
        <div>
          {data.checklistTitle && <ItemTitle className="title">{data.checklistTitle}</ItemTitle>}
          <ul className="checks">{data.checklist.map((item) => <li key={item}><span className="check"><Icon name="check" /></span>{item}</li>)}</ul>
        </div>
      )}
      <Buttons items={data.buttons} />
    </div>
    <ul className="checklist-rows">
      {services.map((service, index) => (
        <li key={service.id}>
          <SmartLink href={serviceHref(service)} className="card">
            {service.image.url && <span className={`fill c-${service.color}`} style={{ '--angle': tiltOf(index) }}><Picture image={service.image} sizes="(min-width: 700px) 220px, 40vw" alt="" /></span>}
            <span><span className="title">{service.title}</span>{service.text && <span className="small soft">{service.text}</span>}</span>
          </SmartLink>
        </li>
      ))}
    </ul>
  </div>
);

const LAYOUTS = { rows: Rows, tinted: Tinted, checklist: Checklist };
export const Services = ({ entry }) => {
  const { services } = useSite();
  const { data, variant } = entry;
  const shown = data.limit > 0 ? services.slice(0, data.limit) : services;
  if (!shown.length) return null;
  const Layout = LAYOUTS[variant] ?? Rows;
  return <Section entry={entry} className={`services services-${variant}`}><Layout data={data} services={shown} /></Section>;
};

/** Draws itself while it scrolls past, led by a dot. */
const Connector = ({ label, flip }) => {
  const ref = useRef(null);
  const motion = useMotion();
  const seen = useSeen(ref);
  useScrollProgress(ref, { enabled: motion === 'full' });
  return (
    <div ref={ref} className="connector" data-flip={flip || undefined} data-drawn={seen || motion !== 'full' || undefined} aria-hidden="true">
      <svg viewBox="0 0 600 150" fill="none">
        <path className="connector-guide" d="M110 0c0 62 40 75 110 75h160c70 0 110 13 110 75" pathLength="1" />
        <path className="connector-line" d="M110 0c0 62 40 75 110 75h160c70 0 110 13 110 75" pathLength="1" />
        <circle className="connector-tip" r="9" />
      </svg>
      {label && <span className="pill c-lemon">{label}</span>}
    </div>
  );
};

export const Process = ({ entry }) => {
  const { data } = entry;
  return (
    <Section entry={entry} className="process">
      <div className="wrap">
        <SectionHead data={data} />
        {data.steps.length > 0 && (
          <ol className="process-steps">
            {data.steps.map((step, index) => (
              <li key={index}>
                <div className="process-row" data-flip={index % 2 === 1 || undefined}>
                  <div className="process-text">
                    {step.label && <p className="pill c-white">{step.label}</p>}
                    <ItemTitle className="title"><Inline text={step.title} /></ItemTitle>
                    {step.text && <p className="soft"><Inline text={step.text} /></p>}
                  </div>
                  {step.image.url && <div className="process-image card"><Picture image={step.image} sizes="(min-width: 900px) 40vw, 90vw" /></div>}
                </div>
                {index < data.steps.length - 1 && <Connector label={data.connectorLabel} flip={index % 2 === 1} />}
              </li>
            ))}
          </ol>
        )}
      </div>
    </Section>
  );
};
