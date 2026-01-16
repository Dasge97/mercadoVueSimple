import express from 'express';
import { requireAuth } from '../middlewares/requiereAuth.js';
import {
  createReservationHandler,
  getReservationByIdHandler,
  listReservationsHandler,
  cancelReservationHandler,
  updateReservationStatusHandler,
} from '../controllers/reservasController.js';
import { listReservationMessages, createReservationMessage } from '../controllers/mensajesController.js';
import { createReservationRating } from '../controllers/valoracionesController.js';

const router = express.Router();

router.post('/', requireAuth, createReservationHandler);
router.get('/', requireAuth, listReservationsHandler);
router.get('/:id', requireAuth, getReservationByIdHandler);
router.put('/:id/cancel', requireAuth, cancelReservationHandler);
router.put('/:id/status', requireAuth, updateReservationStatusHandler);

router.get('/:id/messages', requireAuth, listReservationMessages);
router.post('/:id/messages', requireAuth, createReservationMessage);

router.post('/:id/ratings', requireAuth, createReservationRating);

export default router;
