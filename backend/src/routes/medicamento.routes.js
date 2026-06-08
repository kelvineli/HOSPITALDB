// routes/medicamento.routes.js
import { Router } from 'express';
import { verificarToken, requiereRol } from '../middleware/auth.middleware.js';
import prisma from '../config/prisma.js';

const router = Router();
router.use(verificarToken);

router.get('/', async (req, res) => {
  const { buscar } = req.query;
  const medicamentos = await prisma.medicamento.findMany({
    where: {
      activo: true,
      ...(buscar && { OR: [
        { nombre:        { contains: buscar } },
        { nombreGenerico:{ contains: buscar } },
      ]}),
    },
    orderBy: { nombre: 'asc' },
  });
  res.json(medicamentos);
});

router.post('/', requiereRol('ADMIN'), async (req, res) => {
  try {
    const med = await prisma.medicamento.create({ data: req.body });
    res.status(201).json(med);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/:id', requiereRol('ADMIN'), async (req, res) => {
  try {
    const med = await prisma.medicamento.update({
      where: { id: parseInt(req.params.id) },
      data: req.body,
    });
    res.json(med);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
