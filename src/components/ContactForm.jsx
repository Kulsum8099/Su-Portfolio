import { useId, useRef, useState } from 'react';
import { EMAIL_PATTERN } from '../../shared/content.js';
import { apiRequest } from '../lib/api';
import { useSite } from '../lib/siteStore';
import Icon from './Icon';

const Copyable = ({ label, value, href, contact }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be refused; the address is still a link.
    }
  };
  return (
    <div className="contact-detail">
      <p><span className="small soft">{label}</span><a href={href}>{value}</a></p>
      <button type="button" onClick={copy} aria-label={`${contact.copyLabel} ${label}`}>
        <Icon name={copied ? 'check' : 'copy'} />
        <span aria-live="polite">{copied ? contact.copiedLabel : contact.copyLabel}</span>
      </button>
    </div>
  );
};

export const ContactDetails = () => {
  const { settings: { contact }, profile } = useSite();
  const email = contact.showEmail && profile.email;
  const phone = contact.showPhone && profile.phone;
  if (!email && !phone) return null;
  return (
    <div className="contact-details">
      {email && <Copyable label={contact.emailTitle} value={email} href={`mailto:${email}`} contact={contact} />}
      {phone && <Copyable label={contact.phoneTitle} value={phone} href={`tel:${phone.replace(/[^\d+]/g, '')}`} contact={contact} />}
    </div>
  );
};

const checks = {
  name: (value) => value.trim().length > 0,
  email: (value) => EMAIL_PATTERN.test(value.trim()),
  message: (value) => value.trim().length >= 10,
};

/** The contact form. Every word on it comes from Admin → Contact form. */
const ContactForm = ({ onSent }) => {
  const { settings: { contact } } = useSite();
  const id = useId();
  const form = useRef(null);
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle');
  if (!contact.enabled) return null;

  const submit = async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form.current));
    const found = Object.fromEntries(
      Object.entries(checks).filter(([name, valid]) => !valid(values[name])).map(([name]) => [name, contact[`${name}Error`]]),
    );
    setErrors(found);
    const [first] = Object.keys(found);
    if (first) return form.current.elements[first].focus();

    setState('sending');
    try {
      await apiRequest('/messages', { method: 'POST', body: values });
      setState('sent');
      onSent?.();
    } catch {
      setState('failed');
    }
  };

  if (state === 'sent') {
    return (
      <div className="form-done" role="status">
        <span className="form-tick"><Icon name="check" /></span>
        <p className="title">{contact.successTitle}</p>
        <p className="soft">{contact.successText}</p>
      </div>
    );
  }

  const field = (name, props) => (
    <div className="form-field">
      <label htmlFor={`${id}-${name}`}>{contact[`${name}Label`]}</label>
      {props.rows ? (
        <textarea {...props} {...shared(name)} />
      ) : (
        <input {...props} {...shared(name)} />
      )}
      {errors[name] && <p id={`${id}-${name}-error`} className="form-error">{errors[name]}</p>}
    </div>
  );
  const shared = (name) => ({
    id: `${id}-${name}`,
    name,
    placeholder: contact[`${name}Placeholder`],
    required: true,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${id}-${name}-error` : undefined,
    onChange: errors[name] ? () => setErrors(({ [name]: gone, ...rest }) => rest) : undefined, // eslint-disable-line no-unused-vars
  });

  return (
    <form ref={form} className="contact-form" onSubmit={submit} noValidate>
      {field('name', { type: 'text', autoComplete: 'name', maxLength: 100 })}
      {field('email', { type: 'email', autoComplete: 'email', inputMode: 'email', maxLength: 254 })}
      {field('message', { rows: 4, maxLength: 5000 })}
      {/* Hidden from people; automatic form fillers give themselves away here. */}
      <input className="sr-only" type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      {state === 'failed' && <p className="form-error" role="alert">{contact.sendError}</p>}
      <button type="submit" className="button primary" disabled={state === 'sending'}>
        {state === 'sending' ? contact.sendingLabel : contact.submitLabel}
      </button>
    </form>
  );
};

export default ContactForm;
