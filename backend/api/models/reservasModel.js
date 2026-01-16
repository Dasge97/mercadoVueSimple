import pool from '../config/baseDatos.js';

const baseReservationSelect = `
  SELECT
    r.id,
    r.id_vendedor,
    r.id_comprador,
    r.id_producto,
    r.cantidad,
    r.id_punto_entrega,
    r.estado,
    r.fecha_creacion,
    r.fecha_entrega,
    p.nombre AS producto_nombre,
    p.precio AS producto_precio,
    p.tipo AS producto_tipo,
    p.imagen AS producto_imagen,
    p.id_categoria AS producto_id_categoria,
    pe.lat AS punto_lat,
    pe.lng AS punto_lng,
    pe.descripcion AS punto_descripcion
  FROM reservas r
  JOIN productos p ON p.id = r.id_producto
  JOIN puntos_entrega pe ON pe.id = r.id_punto_entrega
`;

export const getReservationParticipants = async (reservationId) => {
  const [rows] = await pool.query(
    `
      SELECT id, id_vendedor, id_comprador
      FROM reservas
      WHERE id = ?
    `,
    [reservationId]
  );

  return rows[0] || null;
};

export const listReservationsForUser = async (userId) => {
  const [rows] = await pool.query(
    `
      ${baseReservationSelect}
      WHERE r.id_vendedor = ? OR r.id_comprador = ?
      ORDER BY r.fecha_creacion DESC
    `,
    [userId, userId]
  );

  return rows;
};

export const getReservationByIdForUser = async (reservationId, userId) => {
  const [rows] = await pool.query(
    `
      ${baseReservationSelect}
      WHERE r.id = ? AND (r.id_vendedor = ? OR r.id_comprador = ?)
      LIMIT 1
    `,
    [reservationId, userId, userId]
  );

  return rows[0] || null;
};

export const createReservation = async ({
  id_vendedor,
  id_comprador,
  id_producto,
  cantidad,
  id_punto_entrega,
  fecha_entrega,
}) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Bloqueamos el producto para evitar carreras (dos reservas a la vez).
    const [rows] = await conn.query(`SELECT stock FROM productos WHERE id = ? FOR UPDATE`, [
      id_producto,
    ]);

    const currentStock = Number(rows?.[0]?.stock);
    if (!Number.isFinite(currentStock)) {
      const error = new Error('Stock no disponible');
      error.status = 409;
      throw error;
    }

    const qty = Number(cantidad);
    if (!Number.isFinite(qty) || qty <= 0) {
      const error = new Error('Cantidad invalida');
      error.status = 400;
      throw error;
    }

    if (currentStock < qty) {
      const error = new Error('No hay stock suficiente');
      error.status = 409;
      throw error;
    }

    // Descontamos stock
    const [updateResult] = await conn.query(
      `UPDATE productos SET stock = stock - ? WHERE id = ? AND stock >= ?`,
      [qty, id_producto, qty]
    );

    if (updateResult.affectedRows === 0) {
      const error = new Error('No se pudo descontar stock');
      error.status = 409;
      throw error;
    }

    // Creamos la reserva
    const [result] = await conn.query(
      `
        INSERT INTO reservas (
          id_vendedor,
          id_comprador,
          id_producto,
          cantidad,
          id_punto_entrega,
          estado,
          fecha_entrega
        )
        VALUES (?, ?, ?, ?, ?, 'pendiente', ?)
      `,
      [id_vendedor, id_comprador, id_producto, qty, id_punto_entrega, fecha_entrega ?? null]
    );

    await conn.commit();
    return result.insertId;
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
      // ignore
    }
    throw err;
  } finally {
    conn.release();
  }
};

export const updateReservationStatusByVendedor = async ({ reservationId, vendedorId, estado }) => {
  const [result] = await pool.query(
    `
      UPDATE reservas
      SET estado = ?
      WHERE id = ? AND id_vendedor = ?
    `,
    [estado, reservationId, vendedorId]
  );

  return result;
};

export const cancelReservationByComprador = async ({ reservationId, compradorId }) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Bloqueamos la reserva para leer datos consistentes
    const [rows] = await conn.query(
      `
        SELECT id_producto, cantidad, estado
        FROM reservas
        WHERE id = ? AND id_comprador = ?
        FOR UPDATE
      `,
      [reservationId, compradorId]
    );

    const reserva = rows?.[0];
    if (!reserva) {
      const error = new Error('Reserva no encontrada');
      error.status = 404;
      throw error;
    }

    if (!['pendiente', 'aceptada'].includes(String(reserva.estado))) {
      const result = { affectedRows: 0 };
      await conn.commit();
      return result;
    }

    const qty = Number(reserva.cantidad);
    const productoId = Number(reserva.id_producto);

    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(productoId)) {
      const error = new Error('Datos de reserva invalidos');
      error.status = 409;
      throw error;
    }

    // 1) Cambiamos estado
    const [result] = await conn.query(
      `
        UPDATE reservas
        SET estado = 'cancelada'
        WHERE id = ? AND id_comprador = ?
      `,
      [reservationId, compradorId]
    );

    if (result.affectedRows === 0) {
      await conn.commit();
      return result;
    }

    // 2) Devolvemos stock al producto (porque al crear reserva se descontó)
    await conn.query(`UPDATE productos SET stock = stock + ? WHERE id = ?`, [qty, productoId]);

    await conn.commit();
    return result;
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
      // ignore
    }
    throw err;
  } finally {
    conn.release();
  }
};
