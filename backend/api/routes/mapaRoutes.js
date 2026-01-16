import express from 'express';

import { requireAuth } from '../middlewares/requiereAuth.js';
import { updateCords } from '../controllers/mapaController.js';

const router = express.Router();

// Guarda coordenadas del usuario autenticado
router.patch('/me', requireAuth, updateCords);

export default router;

