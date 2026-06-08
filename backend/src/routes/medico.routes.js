// routes/medico.routes.js
import { Router } from 'express';
import { verificarToken, requiereRol } from '../middleware/auth.middleware.js';
import { listarMedicos, obtenerMedico, crearMedico, actualizarMedico, eliminarMedico } from '../controllers/medico.controller.js';

const router = Router();
router.use(verificarToken);

router.get('/',     listarMedicos);
router.get('/:id',  obtenerMedico);

router.post('/',
  requiereRol('ADMIN'),
  crearMedico
);

router.put('/:id',
  requiereRol('ADMIN'),
  actualizarMedico
);

router.delete('/:id',
  requiereRol('ADMIN'),
  eliminarMedico
);

export default router;