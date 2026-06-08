// routes/cita.routes.js
import { Router } from 'express';
import { verificarToken, requiereRol } from '../middleware/auth.middleware.js';
import prisma from '../config/prisma.js';
import { cancelarCita } from '../controllers/transacciones.controller.js';

const router = Router();
router.use(verificarToken);

router.get('/', async (req, res) => {
  const { medicoId, pacienteId, fecha, estado } = req.query;
  const where = {};
  if (medicoId)   where.medicoId   = parseInt(medicoId);
  if (pacienteId) where.pacienteId = parseInt(pacienteId);
  if (estado)     where.estado     = estado;
  if (fecha) {
    const inicio = new Date(`${fecha}T00:00:00.000`);
    const fin = new Date(`${fecha}T23:59:59.999`);

    where.fechaHora = {
      gte: inicio,
      lt: fin,
    };
  }
  const citas = await prisma.cita.findMany({
    where,
    include: {
      paciente: { select: { nombres: true, apellidos: true } },
      medico:   { select: { nombres: true, apellidos: true, especialidad: true } },
    },
    orderBy: { fechaHora: 'desc' },
  });
  res.json(citas);
});

// Obtener una cita por ID con su diagnóstico y prescripciones
router.get('/:id', async (req, res) => {
  try {
    const cita = await prisma.cita.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        paciente: { select: { id: true, nombres: true, apellidos: true, fechaNacimiento: true } },
        medico:   { select: { id: true, nombres: true, apellidos: true, especialidad: true } },
        diagnostico: {
          include: {
            prescripciones: {
              include: {
                medicamento: { select: { id: true, nombre: true, presentacion: true, concentracion: true} },
                medico: { select: { nombres: true, apellidos: true } },
              },
            },
          },
        },
      },
    });
    if (!cita) return res.status(404).json({ error: 'Cita no encontrada.' });
    res.json(cita);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', requiereRol('ADMIN', 'MEDICO', 'RECEPCIONISTA'), async (req, res) => {
  const { pacienteId, medicoId, fechaHora, motivo } = req.body;
  try {
    const cita = await prisma.cita.create({
      data: {
        pacienteId: parseInt(pacienteId),
        medicoId:   parseInt(medicoId),
        fechaHora:  new Date(fechaHora),
        motivo,
      },
    });
    res.status(201).json(cita);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/:citaId/cancelar', cancelarCita);

router.patch('/:id/estado', requiereRol('ADMIN', 'MEDICO'), async (req, res) => {
  const { estado, notas } = req.body;
  try {
    const cita = await prisma.cita.update({
      where: { id: parseInt(req.params.id) },
      data:  { estado, notas },
    });
    res.json(cita);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
