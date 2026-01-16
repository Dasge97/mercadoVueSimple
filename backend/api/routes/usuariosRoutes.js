import express from 'express';

import { fetchUser, register, deleteUser, updateUser } from '../controllers/usuariosController.js';
import { requireAuth } from '../middlewares/requiereAuth.js';
import { listUserRatingsReceived, listUserRatingsSent } from '../controllers/valoracionesController.js';

const router = express.Router();

router.get('/', fetchUser);
router.post('/', register);

router.delete('/me', requireAuth, deleteUser);
router.put('/me', requireAuth, updateUser);

router.delete('/:id', requireAuth, deleteUser);
router.put('/:id', requireAuth, updateUser);

// Valoraciones (extra del Sprint 6)
router.get('/:id/ratings', listUserRatingsReceived);
router.get('/:id/ratings/sent', requireAuth, listUserRatingsSent);

export default router;
