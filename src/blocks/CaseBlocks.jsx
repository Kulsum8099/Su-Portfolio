// Draws a case study from its list of blocks (shared/cms/blocks.js).
import Button from '../components/Button';
import CompareSlider from '../components/CompareSlider';
import Icon from '../components/Icon';
import { GalleryView, VideoPlayer } from '../components/Media';
import Picture from '../components/Picture';
import { Inline, RichText } from '../components/Text';
import { tiltOf } from '../sections/place';
import { SectionBoundary } from '../sections/SectionBoundary';
import { chapterId } from './chapters';

const Caption = ({ text }) => (text ? <figcaption className="small soft">{text}</figcaption> : null);
const moodY = (mood) => 88 - (mood - 1) * 19;

const Column = ({ title, text, image }) =>
  title || text || image.url ? (
    <div>
      {image.url && <Picture image={image} sizes="(min-width: 1000px) 34vw, 92vw" className="rounded" />}
      {title && <h3 className="title">{title}</h3>}
      <RichText text={text} level={4} />
    </div>
  ) : null;

const Journey = ({ data }) => {
  const width = 100 / data.stages.length;
  const points = data.stages.map((stage, index) => [width * (index + 0.5), moodY(stage.mood)]);
  return (
    <div className="journey" tabIndex={0} style={{ '--n': data.stages.length }}>
      <div className="journey-inner">
        <div className="journey-mood">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={points.map((point) => point.join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></svg>
          {data.stages.map((stage, index) => <span key={index} style={{ left: `${points[index][0]}%`, top: `${points[index][1]}%` }}><Icon name={stage.mood >= 3 ? 'smile' : 'frown'} /></span>)}
        </div>
        <ol>
          {data.stages.map((stage, index) => (
            <li key={index} className="card">
              <h3 className="title">{stage.stage}</h3>
              {stage.action && <p className="small">{data.actionLabel && <strong>{data.actionLabel}</strong>}{stage.action}</p>}
              {stage.thought && <p className="small">{data.thoughtLabel && <strong>{data.thoughtLabel}</strong>}{stage.thought}</p>}
              {data.moodLabel && <p className="small soft">{data.moodLabel}: {stage.mood}/5</p>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
};

const BLOCKS = {
  heading: (data, block) => (
    <header id={chapterId(block)} className="chapter-head">
      {data.label && <p className="pill c-blue">{data.label}</p>}
      <h2 className="heading"><Inline text={data.title} /></h2>
      {data.text && <p className="lead soft"><Inline text={data.text} /></p>}
    </header>
  ),
  richText: (data) => <RichText text={data.body} level={3} />,
  quote: (data) => <figure className="pull-quote"><blockquote className="accent-text"><Inline text={data.quote} /></blockquote>{data.by && <figcaption className="soft">{data.by}</figcaption>}</figure>,
  callout: (data) => (
    <div className={`callout fill c-${data.color}`}>
      {data.icon && <span className="tile-icon"><Icon name={data.icon} /></span>}
      <div>{data.title && <h3 className="title">{data.title}</h3>}<p><Inline text={data.text} /></p></div>
    </div>
  ),
  list: (data) => {
    const List = data.style === 'number' ? 'ol' : 'ul';
    return (
      <div className="stacked">
        {data.title && <h3 className="title">{data.title}</h3>}
        <List className={`checks list-${data.style}`}>
          {data.items.map((item, index) => (
            <li key={index}><span className="check" aria-hidden="true">{data.style === 'check' ? <Icon name="check" /> : data.style === 'number' ? index + 1 : ''}</span><span><Inline text={item} /></span></li>
          ))}
        </List>
      </div>
    );
  },
  image: (data) => (
    <figure className={`framed frame-${data.frame} ${data.background !== 'white' ? `fill padded c-${data.background}` : ''}`}>
      <div className="frame-box">
        {data.frame === 'browser' && <span className="window-dots" aria-hidden="true"><i /><i /><i /></span>}
        <Picture image={data.image} sizes={data.width === 'wide' ? '(min-width: 1100px) 1000px, 92vw' : '(min-width: 1000px) 760px, 92vw'} />
      </div>
      <Caption text={data.caption} />
    </figure>
  ),
  gallery: (data) => <GalleryView {...data} />,
  video: (data) => <VideoPlayer {...data} />,
  prototype: (data) => <VideoPlayer {...data} prototype />,
  comparison: (data) => <figure className="stacked"><CompareSlider {...data} sizes="(min-width: 1000px) 760px, 92vw" /><Caption text={data.caption} /></figure>,
  columns: (data) => (
    <div className="two-columns">
      <Column title={data.leftTitle} text={data.leftText} image={data.leftImage} />
      <Column title={data.rightTitle} text={data.rightText} image={data.rightImage} />
    </div>
  ),
  facts: (data) => <dl className="facts card">{data.facts.map((fact, index) => <div key={index}><dt className="small soft">{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>,
  process: (data) => (
    <ol className="steps">
      {data.steps.map((step, index) => (
        <li key={index}>
          <span className="step-dot" aria-hidden="true">{index + 1}</span>
          <div className="stacked">
            <h3 className="title">{step.title}</h3>
            {step.text && <p className="soft"><Inline text={step.text} /></p>}
            <Picture image={step.image} sizes="(min-width: 1000px) 700px, 84vw" className="rounded" />
          </div>
        </li>
      ))}
    </ol>
  ),
  features: (data) => (
    <ul className="features">
      {data.features.map((feature, index) => (
        <li key={index} className={`feature fill c-${feature.color}`}>
          {feature.icon && <span className="tile-icon"><Icon name={feature.icon} /></span>}
          <h3 className="title">{feature.title}</h3>
          {feature.text && <p className="small soft"><Inline text={feature.text} /></p>}
          <Picture image={feature.image} sizes="(min-width: 1000px) 360px, 88vw" className="rounded" />
        </li>
      ))}
    </ul>
  ),
  challenges: (data) => (
    <ul className="challenges">
      {data.pairs.map((pair, index) => (
        <li key={index}>
          <div className="fill c-pink">{data.challengeLabel && <h3 className="title">{data.challengeLabel}</h3>}<p><Inline text={pair.challenge} /></p></div>
          {pair.solution && <div className="fill c-green">{data.solutionLabel && <h3 className="title">{data.solutionLabel}</h3>}<p><Inline text={pair.solution} /></p></div>}
        </li>
      ))}
    </ul>
  ),
  metrics: (data) => (
    <ul className="metrics">
      {data.metrics.map((metric, index) => (
        <li key={index} className={`fill c-${metric.color}`} style={{ '--angle': tiltOf(index) }}>{metric.value && <strong className="stat-value">{metric.value}</strong>}<span>{metric.label}</span></li>
      ))}
    </ul>
  ),
  personas: (data) => (
    <ul className="personas">
      {data.personas.map((persona, index) => (
        <li key={index} className={`fill c-${persona.color}`}>
          <div className="persona-who">
            {persona.photo.url && <span className="avatar"><Picture image={persona.photo} sizes="72px" /></span>}
            <div><h3 className="title">{persona.name}</h3>{persona.role && <p className="small soft">{persona.role}</p>}</div>
          </div>
          {persona.quote && <p className="accent-text"><Inline text={persona.quote} /></p>}
          {[[data.goalsLabel, persona.goals], [data.painsLabel, persona.pains]].map(([label, items], part) => items.length > 0 && (
            <div key={part}>{label && <p><strong>{label}</strong></p>}<ul className="dots small">{items.map((item) => <li key={item}>{item}</li>)}</ul></div>
          ))}
        </li>
      ))}
    </ul>
  ),
  journey: (data) => <Journey data={data} />,
  architecture: (data) => (
    <div className="sitemap" tabIndex={0}>
      <p className="sitemap-root">{data.root}</p>
      <ul>
        {data.branches.map((branch, index) => (
          <li key={index}><p className="fill c-blue">{branch.title}</p>{branch.children.length > 0 && <ul>{branch.children.map((child) => <li key={child}>{child}</li>)}</ul>}</li>
        ))}
      </ul>
    </div>
  ),
  table: (data) => (
    <div className="table-scroll card" tabIndex={0}>
      <table>
        {data.caption && <caption className="title">{data.caption}</caption>}
        {data.columns.length > 0 && <thead><tr>{data.columns.map((column, index) => <th key={index} scope="col">{column}</th>)}</tr></thead>}
        <tbody>{data.rows.map((row, index) => <tr key={index}>{row.cells.map((cell, column) => <td key={column}><Inline text={cell} /></td>)}</tr>)}</tbody>
      </table>
    </div>
  ),
  colors: (data) => (
    <ul className="swatches">
      {data.colors.map((color, index) => (
        <li key={index} className="card"><span style={{ background: color.value }} /><strong>{color.name}</strong><span className="small soft">{color.value}</span>{color.use && <span className="small soft">{color.use}</span>}</li>
      ))}
    </ul>
  ),
  typography: (data) => (
    <ul className="type-samples card">
      {data.samples.map((sample, index) => (
        <li key={index}><p style={{ fontSize: `clamp(1rem, ${sample.size / 9}vw, ${sample.size}px)`, fontWeight: sample.weight }}>{sample.sample}</p><p className="small soft"><strong>{sample.name}</strong>{sample.details && <span>{sample.details}</span>}</p></li>
      ))}
    </ul>
  ),
  button: (data) => <div className="row"><Button {...data} /></div>,
  divider: (data) => (
    <div className={`divider size-${data.size}`} role={data.style === 'space' ? 'presentation' : 'separator'}>
      {data.style === 'line' && <hr />}
      {data.style === 'scribble' && <svg viewBox="0 0 400 20" fill="none" aria-hidden="true"><path d="M2 12c14-16 20 8 34-3s18 10 33 0 20 9 35-1 20 8 34-2 21 9 35 0 20 8 35-1 21 8 34-2 20 9 36 0 20 7 34-2 24 8 84-1" stroke="#cfe83f" strokeWidth="4" strokeLinecap="round" /></svg>}
    </div>
  ),
};

const CaseBlocks = ({ blocks }) =>
  blocks.map((block) => {
    const draw = BLOCKS[block.type];
    return (
      draw && (
        <SectionBoundary key={block.id} watch={block}>
          <div className={`block block-${block.type} width-${block.data.width ?? 'normal'}`} data-block-id={block.id}>{draw(block.data, block)}</div>
        </SectionBoundary>
      )
    );
  });

export default CaseBlocks;
