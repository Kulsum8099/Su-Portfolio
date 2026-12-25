import { Admin } from './Admin.js';
import {
  collectionModels, Faq, Message, Page, Profile, Project, Revision, Service, Setting, Testimonial,
} from './content.js';
import { LoginAttempt } from './LoginAttempt.js';
import { Session } from './Session.js';

export { Admin, collectionModels, Faq, LoginAttempt, Message, Page, Profile, Project, Revision, Service, Session, Setting, Testimonial };

export const allModels = [
  Admin, LoginAttempt, Session, Setting, Page, Profile, Project, Service, Testimonial, Faq, Revision, Message,
];
/** Documents that can use uploaded files. */
export const uploadUsers = [Setting, Page, Profile, Project, Service, Testimonial, Faq, Revision];
