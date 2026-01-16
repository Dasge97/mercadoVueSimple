import { listNotificationsForUser, markNotificationRead } from '../models/notificacionesModel.js';

const parseIntParam = (raw) => Number.parseInt(String(raw), 10);

export const listNotificationsHandler = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      const error = new Error('No autenticado');
      error.status = 401;
      return next(error);
    }

    const notifications = await listNotificationsForUser(userId);
    return res.json({ notifications });
  } catch (error) {
    return next(error);
  }
};

export const markNotificationReadHandler = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      const error = new Error('No autenticado');
      error.status = 401;
      return next(error);
    }

    const notificationId = parseIntParam(req.params.id);
    if (!Number.isFinite(notificationId)) {
      return res.status(400).json({ message: 'ID de notificacion invalido' });
    }

    const result = await markNotificationRead({ notificationId, userId });
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Notificacion no encontrada' });
    }

    return res.json({ id: notificationId, read: true });
  } catch (error) {
    return next(error);
  }
};
