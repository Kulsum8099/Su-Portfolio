import { Router } from 'express';
import { requireAdmin } from '../../middleware/auth.js';
import { noStore } from '../../middleware/security.js';
import { contentRouter } from './content.js';
import { mediaRouter } from './media.js';
import { messagesRouter } from './messages.js';
import { overviewRouter } from './overview.js';
import { pagesRouter } from './pages.js';
import { projectsRouter } from './projects.js';

// Everything below requires a signed-in admin.
export const adminRouter = Router();
adminRouter.use(noStore, requireAdmin);
adminRouter.use(overviewRouter);
adminRouter.use('/projects', projectsRouter);
adminRouter.use('/pages', pagesRouter);
adminRouter.use('/media', mediaRouter);
adminRouter.use('/messages', messagesRouter);
adminRouter.use(contentRouter);
