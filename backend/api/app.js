import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import cookieParser from 'cookie-parser';

import usuariosRoutes from './routes/usuariosRoutes.js';
import loginRoutes from './routes/loginRoutes.js';
import mapaRoutes from './routes/mapaRoutes.js';
import productosRoutes from './routes/productosRoutes.js';
import puntosEntregaRoutes from './routes/puntosEntregaRoutes.js';
import categoriasRoutes from './routes/categoriasRoutes.js';
import saludRoutes from './routes/saludRoutes.js';
import autenticacionRoutes from './routes/autenticacionRoutes.js';
import reservasRoutes from './routes/reservasRoutes.js';
import notificacionesRoutes from './routes/notificacionesRoutes.js';

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

app.use(express.json());

const corsOrigin = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
  : true;

app.use(cors({ origin: corsOrigin, credentials: true }));

const cookieSecret = process.env.COOKIE_SECRET;
if (!cookieSecret) {
  throw new Error('Falta configurar COOKIE_SECRET en el .env');
}
app.use(cookieParser(cookieSecret));

app.use('/uploads', express.static('uploads')); // Para pintar las imágenes de /uploads

// ==============================
// HEALTH CHECK
// ==============================

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'auth-backend' });
});

// Endpoints objetivo del PDF (se mantienen también los legacy /health)
app.use('/api/health', saludRoutes);
app.use('/api/salud', saludRoutes);

// ==============================
// RUTAS
// ==============================

app.get('/', (req, res) => {
  res.send('Conexion establecida.');
});

app.use('/api/usuarios', usuariosRoutes);
app.use('/api/login', loginRoutes);
app.use('/api/map', mapaRoutes);
app.use('/api/productos', productosRoutes);
app.use('/api/puntos-entrega', puntosEntregaRoutes);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/reservas', reservasRoutes);
app.use('/api/notificaciones', notificacionesRoutes);
app.use('/api/autenticacion', autenticacionRoutes);

// Alias EN (mismas rutas, solo cambia el prefijo)
app.use('/api/auth', autenticacionRoutes);
app.use('/api/reservations', reservasRoutes);
app.use('/api/notifications', notificacionesRoutes);
app.use('/api/categories', categoriasRoutes);
app.use('/api/delivery-points', puntosEntregaRoutes);
app.use('/api/products', productosRoutes);
app.use('/api/users', usuariosRoutes);

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// ==============================
// MANEJO GLOBAL DE ERRORES
// ==============================

app.use((err, req, res, next) => {
  console.error('Error capturado:', err);

  let status = 500;
  let message = 'Error interno del servidor';

  // Errores de JWT
  if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
    status = 401;
    message = 'Token invalido o expirado';
  
  // Errores de Base de Datos (SQL)
  } else if (err?.code) {
    switch (err.code) {
      case 'ER_DUP_ENTRY':
        status = 409;
        message = 'Registro duplicado';
        break;
      case 'ER_BAD_FIELD_ERROR':
        status = 400;
        message = 'Campo o columna no valido';
        break;
      case 'ER_NO_REFERENCED_ROW_2':
      case 'ER_ROW_IS_REFERENCED_2':
        status = 409;
        message = 'Violacion de clave foranea';
        break;
      case 'ER_PARSE_ERROR':
        status = 400;
        message = 'Error de sintaxis SQL';
        break;
      case 'ER_ACCESS_DENIED_ERROR':
        status = 403;
        message = 'Acceso denegado a la base de datos';
        break;
      case 'PROTOCOL_CONNECTION_LOST':
        status = 503;
        message = 'Conexion con la base de datos perdida';
        break;
      default:
        message = err.message || message;
    }
  
  // Errores personalizados con status
  } else if (err?.status) {
    status = err.status;
    message = err.message || message;
  
  // Otros errores con mensaje
  } else if (err?.message) {
    message = err.message || message;
  }

  res.status(status).json({ error: message });
});

app.listen(PORT, () => {
  console.log(`Servidor escuchando a http://localhost:${PORT}`);
});
