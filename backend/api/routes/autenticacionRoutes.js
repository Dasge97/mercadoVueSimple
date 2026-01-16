import express from 'express';
import { login, logout, me } from '../controllers/autenticacionController.js';
import { register } from '../controllers/usuariosController.js';
import { requireAuth } from '../middlewares/requiereAuth.js';

const router = express.Router();

router.post('/login', login);
router.post('/register', register);
router.post('/logout', logout);
router.get('/me', requireAuth, me);

export default router;
