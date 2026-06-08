import { Router } from 'express';
import {
  listarPacientes, obtenerPaciente,
  crearPaciente, actualizarPaciente, eliminarPaciente
} from '../controllers/paciente.controller.js';
import { verificarToken, requiereRol, auditarAccion } from '../middleware/auth.middleware.js';

const router = Router();

// Todas las rutas requieren token
router.use(verificarToken);

router.get('/',     listarPacientes);
router.get('/:id',  obtenerPaciente);

// Solo ADMIN, MEDICO y RECEPCIONISTA pueden crear/editar
router.post('/',
  requiereRol('ADMIN', 'MEDICO', 'RECEPCIONISTA'),
  auditarAccion('CREATE', 'paciente'),
  crearPaciente
);
router.put('/:id',
  requiereRol('ADMIN', 'MEDICO', 'RECEPCIONISTA'),
  auditarAccion('UPDATE', 'paciente'),
  actualizarPaciente
);

// Solo ADMIN puede eliminar (lógicamente)
router.delete('/:id',
  requiereRol('ADMIN'),
  auditarAccion('DELETE', 'paciente'),
  eliminarPaciente
);

export default router;
