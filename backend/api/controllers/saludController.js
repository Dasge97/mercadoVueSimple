import pool from '../config/baseDatos.js';

export const health = (req, res) => {
  res.json({ status: 'ok', service: 'auth-backend' });
};

export const healthDb = async (req, res, next) => {
  try {
    await pool.query('SELECT 1 AS ok');
    return res.json({ status: 'ok', db: 'up' });
  } catch (err) {
    const error = err instanceof Error ? err : new Error('Error de base de datos');
    error.status = 503;
    return next(error);
  }
};
