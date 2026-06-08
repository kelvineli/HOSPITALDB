import { Router } from 'express';
import { verificarToken, requiereRol } from '../middleware/auth.middleware.js';
import prisma from '../config/prisma.js';

const router = Router();
router.use(verificarToken);

// Listar diagnósticos (con filtro opcional por paciente)
router.get('/', async (req, res) => {
  try {
    const { pacienteId } = req.query;
    const diagnosticos = await prisma.diagnostico.findMany({
      where: pacienteId ? { pacienteId: parseInt(pacienteId) } : undefined,
      include: {
        paciente: { select: { id: true, nombres: true, apellidos: true } },
        cita:     { select: { id: true, fechaHora: true, motivo: true, medico: {
          select: { nombres: true, apellidos: true, especialidad: true }
        }}},
        prescripciones: { include: { medicamento: true } },
      },
      orderBy: { fechaDx: 'desc' },
    });
    res.json(diagnosticos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Obtener un diagnóstico por id
router.get('/:id', async (req, res) => {
  try {
    const dx = await prisma.diagnostico.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        paciente:      { select: { id: true, nombres: true, apellidos: true } },
        cita:          { select: { id: true, fechaHora: true, motivo: true } },
        prescripciones: { include: { medicamento: true, medico: {
          select: { nombres: true, apellidos: true }
        }}},
      },
    });
    if (!dx) return res.status(404).json({ error: 'Diagnóstico no encontrado.' });
    res.json(dx);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Crear diagnóstico (solo MEDICO o ADMIN)
router.post('/', requiereRol('ADMIN', 'MEDICO'), async (req, res) => {
  try {
    const { pacienteId, citaId, descripcion, codigoCIE10 } = req.body;
    if (!pacienteId || !citaId || !descripcion)
      return res.status(400).json({ error: 'pacienteId, citaId y descripcion son obligatorios.' });

    // Verificar que la cita existe y está completada
    const cita = await prisma.cita.findUnique({ where: { id: parseInt(citaId) } });
    if (!cita) return res.status(404).json({ error: 'Cita no encontrada.' });

    // Verificar que la cita no tenga ya un diagnóstico
    const existente = await prisma.diagnostico.findUnique({ where: { citaId: parseInt(citaId) } });
    if (existente) return res.status(409).json({ error: 'Esta cita ya tiene un diagnóstico.' });

    const dx = await prisma.diagnostico.create({
      data: {
        pacienteId:  parseInt(pacienteId),
        citaId:      parseInt(citaId),
        descripcion,
        codigoCIE10: codigoCIE10 || null,
        fechaDx:     new Date(),
      },
      include: {
        paciente: { select: { nombres: true, apellidos: true } },
        cita:     { select: { fechaHora: true, motivo: true } },
      },
    });

    // Marcar la cita como completada automáticamente
    await prisma.cita.update({
      where: { id: parseInt(citaId) },
      data:  { estado: 'COMPLETADA' },
    });

    res.status(201).json(dx);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;