import { getProductById } from '../models/productosModel.js';
import { getPuntoEntregaById } from '../models/puntosEntregaModel.js';
import {
  cancelReservationByComprador,
  createReservation,
  getReservationByIdForUser,
  getReservationParticipants,
  listReservationsForUser,
  updateReservationStatusByVendedor,
} from '../models/reservasModel.js';
import { createNotification } from '../models/notificacionesModel.js';

const parseIntParam = (raw) => Number.parseInt(String(raw), 10);

export const createReservationHandler = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      const error = new Error('No autenticado');
      error.status = 401;
      return next(error);
    }

    const id_producto = parseIntParam(req.body?.id_producto);
    const id_punto_entrega = parseIntParam(req.body?.id_punto_entrega);
    const cantidad = Number.parseFloat(String(req.body?.cantidad));
    const fecha_entrega = req.body?.fecha_entrega ?? null;

    if (!Number.isFinite(id_producto) || !Number.isFinite(id_punto_entrega)) {
      return res.status(400).json({ message: 'id_producto e id_punto_entrega son obligatorios' });
    }

    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      return res.status(400).json({ message: 'cantidad invalida' });
    }

    const producto = await getProductById(id_producto);
    if (!producto) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }

    const id_vendedor = producto.id_vendedor;
    if (!id_vendedor) {
      return res.status(409).json({ message: 'Producto sin vendedor' });
    }

    if (String(id_vendedor) === String(userId)) {
      return res.status(400).json({ message: 'No puedes reservar tu propio producto' });
    }

    const punto = await getPuntoEntregaById(id_punto_entrega);
    if (!punto) {
      return res.status(404).json({ message: 'Punto de entrega no encontrado' });
    }

    if (String(punto.id_vendedor) !== String(id_vendedor)) {
      return res.status(400).json({ message: 'El punto de entrega no pertenece al vendedor del producto' });
    }

    const reservationId = await createReservation({
      id_vendedor,
      id_comprador: userId,
      id_producto,
      cantidad,
      id_punto_entrega,
      fecha_entrega,
    });

    await createNotification({ reservationId, userId: id_vendedor, tipo: 'recibido' });

    const reservation = await getReservationByIdForUser(reservationId, userId);
    return res.status(201).json({ reservation });
  } catch (error) {
    return next(error);
  }
};

export const listReservationsHandler = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      const error = new Error('No autenticado');
      error.status = 401;
      return next(error);
    }

    const rows = await listReservationsForUser(userId);
    return res.json({ reservations: rows });
  } catch (error) {
    return next(error);
  }
};

export const getReservationByIdHandler = async (req, res, next) => {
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

    const reservation = await getReservationByIdForUser(reservationId, userId);
    if (!reservation) {
      return res.status(404).json({ message: 'Reserva no encontrada' });
    }

    return res.json({ reservation });
  } catch (error) {
    return next(error);
  }
};

export const cancelReservationHandler = async (req, res, next) => {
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

    if (String(participants.id_comprador) !== String(userId)) {
      return res.status(403).json({ message: 'No autorizado' });
    }

    const result = await cancelReservationByComprador({ reservationId, compradorId: userId });
    if (result.affectedRows === 0) {
      return res.status(409).json({ message: 'No se puede cancelar en el estado actual' });
    }

    await createNotification({ reservationId, userId: participants.id_vendedor, tipo: 'cancelada' });

    const reservation = await getReservationByIdForUser(reservationId, userId);
    return res.json({ reservation });
  } catch (error) {
    return next(error);
  }
};

export const updateReservationStatusHandler = async (req, res, next) => {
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

    const estado = req.body?.estado ? String(req.body.estado) : '';
    const allowed = new Set(['aceptada', 'rechazada', 'completada', 'pendiente']);
    if (!allowed.has(estado)) {
      return res.status(400).json({ message: 'estado invalido' });
    }

    const participants = await getReservationParticipants(reservationId);
    if (!participants) {
      return res.status(404).json({ message: 'Reserva no encontrada' });
    }

    if (String(participants.id_vendedor) !== String(userId)) {
      return res.status(403).json({ message: 'No autorizado' });
    }

    const result = await updateReservationStatusByVendedor({
      reservationId,
      vendedorId: userId,
      estado,
    });

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Reserva no encontrada' });
    }

    if (estado === 'aceptada') {
      await createNotification({ reservationId, userId: participants.id_comprador, tipo: 'aceptada' });
    }

    const reservation = await getReservationByIdForUser(reservationId, userId);
    return res.json({ reservation });
  } catch (error) {
    return next(error);
  }
};
