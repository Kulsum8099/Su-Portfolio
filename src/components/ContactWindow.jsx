import { useSite } from '../lib/siteStore';
import ContactForm, { ContactDetails } from './ContactForm';
import Dialog from './Dialog';
import Icon from './Icon';

/** The contact popup, drawn as a small browser window. */
const ContactWindow = ({ open, onClose }) => {
  const { settings: { contact, text } } = useSite();
  return (
    <Dialog open={open} onClose={onClose} labelledBy="contact-title" className="contact-window">
      <div className="window-bar">
        <span className="window-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="small">{contact.windowTitle}</span>
        <button type="button" onClick={onClose} aria-label={text.close}><Icon name="close" /></button>
      </div>
      <div className="contact-body">
        <h2 id="contact-title" className="heading">{contact.title}</h2>
        {contact.intro && <p className="soft">{contact.intro}</p>}
        <ContactDetails />
        <ContactForm />
      </div>
    </Dialog>
  );
};

export default ContactWindow;
