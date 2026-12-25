import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import CaseBlocks from '../blocks/CaseBlocks';
import { chapterId } from '../blocks/chapters';
import { Clip } from '../components/Decor';
import Icon from '../components/Icon';
import Picture from '../components/Picture';
import SmartLink from '../components/SmartLink';
import { Inline } from '../components/Text';
import { useProject, useSite, useText } from '../lib/siteStore';
import { usePageMeta } from '../lib/usePageMeta';
import NotFound from './NotFound';
import '../sections/sections.css';
import '../blocks/case.css';

/** Marks the chapter being read in "On this page". */
function useCurrentChapter(ids) {
  const [current, setCurrent] = useState('');
  const key = ids.join(' ');
  useEffect(() => {
    if (!key) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setCurrent(entry.target.id)),
      { rootMargin: '-20% 0px -70% 0px' },
    );
    key.split(' ').forEach((id) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [key]);
  return current || ids[0];
}

const Facts = ({ project }) => {
  const text = useText();
  const facts = [
    [text.roleLabel, project.role], [text.clientLabel, project.client], [text.timelineLabel, project.timeline], [text.yearLabel, project.year],
    [text.typeLabel, project.projectType], [text.platformLabel, project.platform], [text.industryLabel, project.industry],
  ].filter(([, value]) => value);
  if (!facts.length && !project.technologies.length && !project.links.length) return null;
  return (
    <div className="case-facts">
      {(facts.length > 0 || project.technologies.length > 0) && (
        <dl>
          {facts.map(([label, value]) => <div key={label}><dt className="small soft">{label}</dt><dd>{value}</dd></div>)}
          {project.technologies.length > 0 && <div><dt className="small soft">{text.toolsLabel}</dt><dd className="tags">{project.technologies.map((tool) => <span key={tool} className="tag">{tool}</span>)}</dd></div>}
        </dl>
      )}
      {project.links.length > 0 && <div className="row">{project.links.map((link) => <SmartLink key={link.url} href={link.url} className="button secondary">{link.label}<Icon name="arrow-up-right" /></SmartLink>)}</div>}
    </div>
  );
};

const CaseStudy = ({ project }) => {
  const { projects } = useSite();
  const text = useText();
  usePageMeta({ project });
  const chapters = project.blocks.filter((block) => block.type === 'heading').map((block) => ({ id: chapterId(block), title: block.data.title }));
  const current = useCurrentChapter(chapters.map((chapter) => chapter.id));
  const position = projects.findIndex((item) => item.slug === project.slug);
  const next = projects.length > 1 ? projects[(position + 1) % projects.length] : null;

  return (
    <article className="case">
      <header className={`section case-head page-first fill c-${project.accent}`} data-section-id="project">
        <div className="wrap">
          <div className="case-intro">
            {text.allProjects && <SmartLink href="/projects" className="button plain case-back"><Icon name="arrow-left" />{text.allProjects}</SmartLink>}
            {project.category && <p className="pill c-white">{project.category}</p>}
            <h1 className="heading case-title">{project.title}</h1>
            {project.subtitle && <p className="accent-text case-subtitle">{project.subtitle}</p>}
            {project.summary && <p className="lead"><Inline text={project.summary} /></p>}
            <Facts project={project} />
          </div>
          {project.coverImage.url && (
            <div className="window-card case-cover">
              <Clip color="#3b4fe0" />
              <span className="window-dots" aria-hidden="true"><i /><i /><i /></span>
              <span className="window-image"><Picture image={project.coverImage} sizes="(min-width: 1000px) 46vw, 92vw" priority /></span>
            </div>
          )}
        </div>
      </header>

      <div className="section bg-paper case-body">
        <div className={`wrap ${chapters.length > 1 ? 'case-layout' : ''}`}>
          {chapters.length > 1 && (
            <nav className="case-toc" aria-label={text.onThisPage}>
              <p className="small soft">{text.onThisPage}</p>
              <ol>
                {chapters.map((chapter) => (
                  <li key={chapter.id}><a href={`#${chapter.id}`} aria-current={chapter.id === current ? 'location' : undefined}>{chapter.title}</a></li>
                ))}
              </ol>
            </nav>
          )}
          <div className="case-blocks"><CaseBlocks blocks={project.blocks} /></div>
        </div>
      </div>

      {next && next.slug !== project.slug && (
        <aside className={`section space-compact case-next fill c-${next.accent}`}>
          <SmartLink href={`/projects/${next.slug}`} className="wrap">
            <span><span className="soft">{text.nextProject}</span><span className="heading">{next.title}</span></span>
            {next.coverImage.url && <span className="case-next-image"><Picture image={next.coverImage} sizes="(min-width: 700px) 320px, 60vw" alt="" /></span>}
            <span className="round"><Icon name="arrow-right" /></span>
          </SmartLink>
        </aside>
      )}
    </article>
  );
};

const ProjectPage = () => {
  const slug = useParams().slug.toLowerCase();
  const site = useSite();
  const { data, error } = useProject(slug);
  const summary = site.projects.find((item) => item.slug === slug);
  const project = site.previewProject ?? data;
  if (error && !project) {
    if (error.status === 404) return <NotFound project />;
    throw error;
  }
  // The header is drawn from the project list right away, so nothing jumps later.
  if (!project) {
    return summary ? <CaseStudy key={slug} project={{ client: '', projectType: '', platform: '', industry: '', links: [], seo: {}, blocks: [], ...summary }} /> : <div className="page-skeleton" aria-busy="true" />;
  }
  return <CaseStudy key={slug} project={project} />;
};

export default ProjectPage;
