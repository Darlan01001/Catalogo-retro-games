import { Router } from 'express';
import { verificar } from '../controllers/saude.js';

const router = Router();

router.get('/', verificar);

export default router;
