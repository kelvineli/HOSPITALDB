// routes/ingreso.routes.js
import { Router } from 'express';
import { verificarToken, requiereRol } from '../middleware/auth.middleware.js';
import { registrarIngreso, darAltaPaciente } from '../controllers/transacciones.controller.js';
import prisma from '../config/prisma.js';

const router = Router();
router.use(verificarToken);

// Áreas del hospital
router.get('/areas', async (req, res) => {
  const areas = await prisma.areaHospital.findMany({ orderBy: { nombre: 'asc' } });
  res.json(areas);
});

router.get('/', async (req, res) => {
  const ingresos = await prisma.ingreso.findMany({
    where: { estado: 'ACTIVO' },
    include: {
      paciente: { select: { nombres: true, apellidos: true } },
      area:     { select: { nombre: true, piso: true } },
    },
    orderBy: { fechaIngreso: 'desc' },
  });
  res.json(ingresos);
});

router.post('/', requiereRol('ADMIN', 'MEDICO', 'RECEPCIONISTA'), registrarIngreso);
router.patch('/:ingresoId/alta', requiereRol('ADMIN', 'MEDICO'), darAltaPaciente);

export default router;
