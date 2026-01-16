import express from 'express';
import { health, healthDb } from '../controllers/saludController.js';

const router = express.Router();

router.get('/', health);
router.get('/db', healthDb);

export default router;
