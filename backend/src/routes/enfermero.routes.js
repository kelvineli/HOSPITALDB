// routes/enfermero.routes.js
import { Router } from 'express';
import { verificarToken, requiereRol } from '../middleware/auth.middleware.js';
import { listarEnfermeros, obtenerEnfermero, crearEnfermero, actualizarEnfermero, eliminarEnfermero } from '../controllers/enfermero.controller.js';

const router = Router();
router.use(verificarToken);

router.get('/',     listarEnfermeros);
router.get('/:id',  obtenerEnfermero);

router.post('/',
  requiereRol('ADMIN'),
  crearEnfermero
);

router.put('/:id',
  requiereRol('ADMIN'),
  actualizarEnfermero
);

router.delete('/:id',
  requiereRol('ADMIN'),
  eliminarEnfermero
);

export default router;
