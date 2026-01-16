import pool from '../config/baseDatos.js';

export const listMessagesByReservation = async (reservationId) => {
  const [rows] = await pool.query(
    `
      SELECT
        id,
        id_reserva,
        id_comprador AS sender_id,
        id_vendedor AS recipient_id,
        mensaje,
        fecha_creacion
      FROM mensajes
      WHERE id_reserva = ?
      ORDER BY fecha_creacion ASC, id ASC
    `,
    [reservationId]
  );

  return rows;
};

export const createMessage = async ({ reservationId, senderId, recipientId, mensaje }) => {
  const [result] = await pool.query(
    `
      INSERT INTO mensajes (id_reserva, id_comprador, id_vendedor, mensaje)
      VALUES (?, ?, ?, ?)
    `,
    [reservationId, senderId, recipientId, mensaje]
  );

  return result.insertId;
};
