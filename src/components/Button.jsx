import Icon from './Icon';
import SmartLink from './SmartLink';
import { Pin } from './Decor';

const Button = ({ label, href, style = 'primary', icon, className = '' }) =>
  label ? (
    <SmartLink href={href} className={`button ${style} ${className}`}>
      {style === 'pinned' && <Pin className="button-pin" />}
      <span>{label}</span>
      <Icon name={icon} />
    </SmartLink>
  ) : null;

export const Buttons = ({ items, center }) =>
  items?.length ? <div className={`row ${center ? 'center' : ''}`}>{items.map((item, index) => <Button key={index} {...item} />)}</div> : null;

export default Button;
