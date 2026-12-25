import { fill, useSite, useText } from '../lib/siteStore';
import { Buttons } from './Button';
import { Sticker } from './Decor';
import Icon from './Icon';
import Picture from './Picture';
import SmartLink from './SmartLink';
import { Inline } from './Text';

/** Social links from Profile, with LinkedIn, email and phone first. */
export const Socials = ({ contact = false }) => {
  const { profile, settings } = useSite();
  const links = [
    profile.linkedin && { label: 'LinkedIn', url: profile.linkedin, icon: 'linkedin' },
    ...profile.socials,
    contact && profile.email && { label: settings.contact.emailTitle, url: `mailto:${profile.email}`, icon: 'mail' },
    contact && profile.phone && { label: settings.contact.phoneTitle, url: `tel:${profile.phone.replace(/[^\d+]/g, '')}`, icon: 'phone' },
  ].filter(Boolean);
  if (!links.length) return null;
  return (
    <ul className="socials">
      {links.map((link) => (
        <li key={link.url}>
          <SmartLink href={link.url} className="round" aria-label={link.label}><Icon name={link.icon || 'globe'} /></SmartLink>
          <span className="social-label" aria-hidden="true">{link.label}</span>
        </li>
      ))}
    </ul>
  );
};

const Footer = () => {
  const { settings: { footer, brand } } = useSite();
  const text = useText();
  if (!footer.enabled) return null;
  const lines = footer.heading.split('\n').filter(Boolean);
  return (
    <footer className={`footer fill c-${footer.frameColor}`} data-section-id="footer">
      {footer.pattern && (
        <div className="footer-pattern" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((row) => <span key={row} data-text={`${footer.pattern} `.repeat(6)} />)}
        </div>
      )}
      <div className="footer-panel tone-light" style={{ '--overlay': footer.overlay / 100 }}>
        <div className="section-bg"><Picture image={footer.image} alt="" /></div>
        <div className="footer-top">
          {footer.showSocials && <Socials contact={footer.showContact} />}
          {footer.kicker && <p className="lead kicker"><Inline text={footer.kicker} /></p>}
        </div>
        <div className="footer-main">
          {lines.length > 0 && (
            <h2 className="heading footer-heading">
              {lines.map((line, index) => (
                <span key={index} className="line"><Inline text={line} /></span>
              ))}
            </h2>
          )}
          {footer.chips.length > 0 && <div className="footer-chips">{footer.chips.map((chip, index) => <Sticker key={index} {...chip} />)}</div>}
          <Buttons items={footer.button} />
        </div>
      </div>
      <div className="footer-bottom">
        <SmartLink href="/#home" className="footer-logo" aria-label={`${brand.logoText || brand.siteName}, ${text.homeLink}`}>
          {brand.logoImage.url ? <Picture image={brand.logoImage} sizes="180px" alt="" /> : brand.logoText}
        </SmartLink>
        {footer.links.length > 0 && (
          <ul>{footer.links.map((link, index) => <li key={index}><SmartLink href={link.href}>{link.label}</SmartLink></li>)}</ul>
        )}
        {(footer.copyright || footer.note) && (
          <p className="small">
            {fill(footer.copyright, { year: new Date().getFullYear() })}
            {footer.note && <><br />{footer.note}</>}
          </p>
        )}
      </div>
    </footer>
  );
};

export default Footer;
