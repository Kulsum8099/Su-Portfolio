import { Link } from 'react-router';
import { CONTACT_LINK, isSafeHref, RESUME_LINK } from '../../shared/cms/links.js';
import { prefetchProject, useSite } from '../lib/siteStore';
import { useUi } from '../lib/ui';

/** Follows any address an admin can enter: a page, a section, the contact window, the résumé or another site. */
const SmartLink = ({ href, children, className, ...rest }) => {
  const { openContact } = useUi();
  const { profile, settings } = useSite();
  if (!isSafeHref(href)) return null;

  if (href === CONTACT_LINK) {
    return <button type="button" className={className} {...rest} onClick={openContact}>{children}</button>;
  }
  if (href === RESUME_LINK) {
    if (!profile.resume) return null; // nothing to download yet
    return <a href={profile.resume} target="_blank" rel="noreferrer" className={className} {...rest}>{children}</a>;
  }
  if (/^(mailto|tel):/i.test(href)) return <a href={href} className={className} {...rest}>{children}</a>;
  if (/^https?:/i.test(href)) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={className} {...rest}>
        {children}
        {settings.text.newTab && <span className="sr-only"> {settings.text.newTab}</span>}
      </a>
    );
  }
  // Files and the admin panel are not pages of this app.
  if (/^\/(api|admin)(\/|$)/.test(href)) return <a href={href} className={className} {...rest}>{children}</a>;

  const project = /^\/projects\/([^/?#]+)$/.exec(href)?.[1];
  const warm = project ? () => prefetchProject(project) : undefined;
  return <Link to={href} className={className} onPointerEnter={warm} onFocus={warm} {...rest}>{children}</Link>;
};

export default SmartLink;
