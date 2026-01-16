import { createMessage, listMessagesByReservation } from '../models/mensajesModel.js';
import { getReservationParticipants } from '../models/reservasModel.js';

const parseIntParam = (raw) => Number.parseInt(String(raw), 10);

export const listReservationMessages = async (req, res, next) => {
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

    const isMember =
      String(participants.id_vendedor) === String(userId) ||
      String(participants.id_comprador) === String(userId);
    if (!isMember) {
      return res.status(403).json({ message: 'No autorizado' });
    }

    const messages = await listMessagesByReservation(reservationId);
    return res.json({ reservationId, messages });
  } catch (error) {
    return next(error);
  }
};

export const createReservationMessage = async (req, res, next) => {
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

    const mensaje = req.body?.mensaje ? String(req.body.mensaje).trim() : '';
    if (!mensaje) {
      return res.status(400).json({ message: 'mensaje es obligatorio' });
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
    const messageId = await createMessage({ reservationId, senderId: userId, recipientId, mensaje });

    return res.status(201).json({
      message: {
        id: messageId,
        id_reserva: reservationId,
        sender_id: userId,
        recipient_id: recipientId,
        mensaje,
      },
    });
  } catch (error) {
    return next(error);
  }
};
