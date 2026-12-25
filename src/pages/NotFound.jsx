import { Link } from 'react-router';
import Icon from '../components/Icon';
import { useText } from '../lib/siteStore';
import { usePageMeta } from '../lib/usePageMeta';

const NotFound = ({ project = false }) => {
  const text = useText();
  const title = project ? text.missingProjectTitle : text.missingTitle;
  usePageMeta({ name: title });
  return (
    <section className="section bg-paper page-first missing">
      <div className="wrap section-head">
        {text.missingCode && (
          <p className="missing-code" aria-hidden="true">
            {[...text.missingCode].map((character, index) => <span key={index} className={`fill ${['c-pink', 'c-lemon', 'c-blue'][index % 3]}`}>{character}</span>)}
          </p>
        )}
        <h1 className="heading">{title}</h1>
        <p className="lead">{project ? text.missingProjectText : text.missingText}</p>
        <div className="row center">
          <Link to="/" className="button primary"><Icon name="home" />{text.homeButton}</Link>
          <Link to="/projects" className="button secondary">{text.projectsButton}</Link>
        </div>
      </div>
    </section>
  );
};

export default NotFound;
