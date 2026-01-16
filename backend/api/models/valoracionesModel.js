import pool from '../config/baseDatos.js';

export const getRatingByReservationAndAuthor = async ({ reservationId, authorId }) => {
  const [rows] = await pool.query(
    `
      SELECT id
      FROM valoraciones
      WHERE id_reserva = ? AND id_autor = ?
      LIMIT 1
    `,
    [reservationId, authorId]
  );

  return rows[0] || null;
};

export const createRating = async ({
  reservationId,
  authorId,
  recipientId,
  nota_producto,
  nota_entrega,
  nota_negociacion,
  comentario,
}) => {
  const [result] = await pool.query(
    `
      INSERT INTO valoraciones (
        id_reserva,
        id_autor,
        id_destinatario,
        nota_producto,
        nota_entrega,
        nota_negociacion,
        comentario
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [
      reservationId,
      authorId,
      recipientId,
      nota_producto ?? null,
      nota_entrega ?? null,
      nota_negociacion ?? null,
      comentario ?? null,
    ]
  );

  return result.insertId;
};

export const listRatingsReceived = async (userId) => {
  const [rows] = await pool.query(
    `
      SELECT
        id,
        id_reserva,
        id_autor,
        id_destinatario,
        nota_producto,
        nota_entrega,
        nota_negociacion,
        comentario,
        fecha_creacion
      FROM valoraciones
      WHERE id_destinatario = ?
      ORDER BY fecha_creacion DESC
    `,
    [userId]
  );

  return rows;
};

export const listRatingsSent = async (userId) => {
  const [rows] = await pool.query(
    `
      SELECT
        id,
        id_reserva,
        id_autor,
        id_destinatario,
        nota_producto,
        nota_entrega,
        nota_negociacion,
        comentario,
        fecha_creacion
      FROM valoraciones
      WHERE id_autor = ?
      ORDER BY fecha_creacion DESC
    `,
    [userId]
  );

  return rows;
};
