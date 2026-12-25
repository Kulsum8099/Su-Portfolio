import { SectionBoundary } from './SectionBoundary';
import { About, Marquee, RoleWords, Skills, SocialProof, Statement } from './intro';
import { Contact, Cta, Faqs, Testimonials } from './closing';
import { Gallery, MediaText, RichTextSection, Video } from './media';
import { FeaturedProject, Projects } from './projects';
import { Process, Services } from './services';
import { Bento, Comparison, Experience, Tools } from './showcase';
import Hero from './Hero';
import { PlaceContext } from './place';
import './sections.css';

const COMPONENTS = {
  hero: Hero, socialProof: SocialProof, roleWords: RoleWords, about: About, statement: Statement, services: Services, process: Process,
  marquee: Marquee, projects: Projects, featuredProject: FeaturedProject, comparison: Comparison, bento: Bento, tools: Tools,
  experience: Experience, skills: Skills, testimonials: Testimonials, faqs: Faqs, cta: Cta, contact: Contact, richText: RichTextSection,
  mediaText: MediaText, gallery: Gallery, video: Video,
};

const Sections = ({ entries, offset }) =>
  entries.map((entry, index) => {
    const Component = COMPONENTS[entry.type];
    return (
      Component && (
        <SectionBoundary key={`${entry.id}-${entry.variant}`} watch={entry}>
          <PlaceContext value={{ index: index + offset }}><Component entry={entry} /></PlaceContext>
        </SectionBoundary>
      )
    );
  });

export default Sections;
