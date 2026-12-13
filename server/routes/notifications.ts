import { Router } from 'express';
import { AuthenticatedRequest, requireAuth } from '../auth';
import { db, getNotificationsForUser } from '../db';

export const notificationsRouter = Router();
notificationsRouter.use(requireAuth);

notificationsRouter.get('/', (req: AuthenticatedRequest, res) => {
  const notifications = getNotificationsForUser(req.userId!);
  res.json({ notifications });
});

notificationsRouter.post('/read-all', (req: AuthenticatedRequest, res) => {
  db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(req.userId!);
  res.json({ ok: true });
});
