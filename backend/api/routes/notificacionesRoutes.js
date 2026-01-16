import express from 'express';
import { requireAuth } from '../middlewares/requiereAuth.js';
import {
  listNotificationsHandler,
  markNotificationReadHandler,
} from '../controllers/notificacionesController.js';

const router = express.Router();

router.get('/', requireAuth, listNotificationsHandler);
router.patch('/:id/read', requireAuth, markNotificationReadHandler);

export default router;
