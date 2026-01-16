import { getReservationParticipants } from '../models/reservasModel.js';
import {
  createRating,
  getRatingByReservationAndAuthor,
  listRatingsReceived,
  listRatingsSent,
} from '../models/valoracionesModel.js';

const parseIntParam = (raw) => Number.parseInt(String(raw), 10);

const parseNota = (raw) => {
  if (raw === undefined || raw === null || raw === '') return null;
  const n = Number.parseInt(String(raw), 10);
  return Number.isFinite(n) ? n : NaN;
};

const isNotaValid = (n) => n === null || (Number.isFinite(n) && n >= 1 && n <= 5);

export const createReservationRating = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      const error = new Error('No autenticado');
      error.status = 401;
      return next(error);
    }

    const reservationId = parseIntParam(req.params.id);
    if (!Number.isFinite(reservationId)) {
      return res.status(400).json({ message: 'ID de reserva invalido' });
    }

    const participants = await getReservationParticipants(reservationId);
    if (!participants) {
      return res.status(404).json({ message: 'Reserva no encontrada' });
    }

    const isVendedor = String(participants.id_vendedor) === String(userId);
    const isComprador = String(participants.id_comprador) === String(userId);
    if (!isVendedor && !isComprador) {
      return res.status(403).json({ message: 'No autorizado' });
    }

    const recipientId = isVendedor ? participants.id_comprador : participants.id_vendedor;

    const existing = await getRatingByReservationAndAuthor({ reservationId, authorId: userId });
    if (existing) {
      return res.status(409).json({ message: 'Ya existe una valoracion para esta reserva' });
    }

    const nota_producto = parseNota(req.body?.nota_producto);
    const nota_entrega = parseNota(req.body?.nota_entrega);
    const nota_negociacion = parseNota(req.body?.nota_negociacion);
    const comentario = req.body?.comentario ?? null;

    if (!isNotaValid(nota_producto) || !isNotaValid(nota_entrega) || !isNotaValid(nota_negociacion)) {
      return res.status(400).json({ message: 'Las notas deben estar entre 1 y 5' });
    }

    if (nota_producto === null && nota_entrega === null && nota_negociacion === null) {
      return res.status(400).json({ message: 'Debes enviar al menos una nota' });
    }

    const ratingId = await createRating({
      reservationId,
      authorId: userId,
      recipientId,
      nota_producto,
      nota_entrega,
      nota_negociacion,
      comentario,
    });

    return res.status(201).json({ rating: { id: ratingId } });
  } catch (error) {
    return next(error);
  }
};

export const listUserRatingsReceived = async (req, res, next) => {
  try {
    const userId = parseIntParam(req.params.id);
    if (!Number.isFinite(userId)) {
      return res.status(400).json({ message: 'ID de usuario invalido' });
    }

    const ratings = await listRatingsReceived(userId);
    return res.json({ ratings });
  } catch (error) {
    return next(error);
  }
};

export const listUserRatingsSent = async (req, res, next) => {
  try {
    const authId = req.user?.id;
    if (!authId) {
      const error = new Error('No autenticado');
      error.status = 401;
      return next(error);
    }

    const userId = parseIntParam(req.params.id);
    if (!Number.isFinite(userId)) {
      return res.status(400).json({ message: 'ID de usuario invalido' });
    }

    if (String(userId) !== String(authId)) {
      return res.status(403).json({ message: 'No autorizado' });
    }

    const ratings = await listRatingsSent(userId);
    return res.json({ ratings });
  } catch (error) {
    return next(error);
  }
};
