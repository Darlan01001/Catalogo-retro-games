import { Router } from 'express';
import { listar, buscarPorId, criar, atualizar, remover } from '../controllers/jogos.js';
import { exigirLogin } from '../middlewares/auth.js';

const router = Router();

// Leitura pública
router.get('/', listar);
router.get('/:id', buscarPorId);

// Escrita exige login (token do Google verificado no servidor)
router.post('/', exigirLogin, criar);
router.put('/:id', exigirLogin, atualizar);
router.delete('/:id', exigirLogin, remover);

export default router;
