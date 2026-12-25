import { useSite } from '../lib/siteStore';
import Icon from './Icon';
import SmartLink from './SmartLink';

const QuickContact = () => {
  const { extras } = useSite().settings;
  if (!extras.quickEnabled || !extras.quickHref) return null;
  return (
    <aside aria-label={extras.quickLabel}>
      <SmartLink href={extras.quickHref} className="quick" data-side={extras.quickSide} aria-label={extras.quickLabel}>
        <Icon name={extras.quickIcon} />
        <span className="quick-label" aria-hidden="true">{extras.quickLabel}</span>
      </SmartLink>
    </aside>
  );
};

export default QuickContact;
