import pool from '../config/baseDatos.js';

export const createNotification = async ({ reservationId, userId, tipo }) => {
  const [result] = await pool.query(
    `
      INSERT INTO notificaciones (id_reserva, id_usuario, tipo, leida)
      VALUES (?, ?, ?, FALSE)
    `,
    [reservationId, userId, tipo]
  );

  return result.insertId;
};

export const listNotificationsForUser = async (userId) => {
  const [rows] = await pool.query(
    `
      SELECT
        id,
        id_reserva,
        id_usuario,
        tipo,
        leida,
        fecha_creacion
      FROM notificaciones
      WHERE id_usuario = ?
      ORDER BY leida ASC, fecha_creacion DESC
    `,
    [userId]
  );

  return rows;
};

export const markNotificationRead = async ({ notificationId, userId }) => {
  const [result] = await pool.query(
    `
      UPDATE notificaciones
      SET leida = TRUE
      WHERE id = ? AND id_usuario = ?
    `,
    [notificationId, userId]
  );

  return result;
};
