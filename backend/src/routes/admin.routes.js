// routes/admin.routes.js
import { Router } from 'express';
import { verificarToken, requiereRol } from '../middleware/auth.middleware.js';
import prisma from '../config/prisma.js';

const router = Router();
router.use(verificarToken, requiereRol('ADMIN'));

// Ver auditoría
router.get('/auditoria', async (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  const [logs, total] = await prisma.$transaction([
    prisma.auditoriaAcceso.findMany({
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
      include: { usuario: { select: { username: true, rol: true } } },
      orderBy: { creadoEn: 'desc' },
    }),
    prisma.auditoriaAcceso.count(),
  ]);
  res.json({ data: logs, total });
});

// Listar usuarios del sistema
router.get('/usuarios', async (req, res) => {
  const usuarios = await prisma.usuarioSistema.findMany({
    select: { id: true, username: true, rol: true, activo: true, ultimoAcceso: true, creadoEn: true },
    orderBy: { creadoEn: 'desc' },
  });
  res.json(usuarios);
});

// Activar / desactivar usuario
router.patch('/usuarios/:id/estado', async (req, res) => {
  const { activo } = req.body;
  const usuario = await prisma.usuarioSistema.update({
    where: { id: parseInt(req.params.id) },
    data:  { activo },
    select: { id: true, username: true, rol: true, activo: true },
  });
  res.json(usuario);
});

router.post('/areas', async (req, res) => {
  const area = await prisma.areaHospital.create({ data: req.body });
  res.status(201).json(area);
});

export default router;
