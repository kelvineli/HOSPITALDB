import { Router } from 'express';
import { verificarToken, requiereRol } from '../middleware/auth.middleware.js';
import prisma from '../config/prisma.js';

const router = Router();
router.use(verificarToken);

// Listar todas las prescripciones (con filtros opcionales)
router.get('/', async (req, res) => {
  try {
    const { diagnosticoId, medicoId } = req.query;
    const prescripciones = await prisma.prescripcion.findMany({
      where: {
        ...(diagnosticoId ? { diagnosticoId: parseInt(diagnosticoId) } : {}),
        ...(medicoId      ? { medicoId:      parseInt(medicoId) }      : {}),
      },
      include: {
        medicamento: true,
        medico:      { select: { nombres: true, apellidos: true, especialidad: true } },
        diagnostico: {
          include: {
            paciente: { select: { nombres: true, apellidos: true } },
          },
        },
      },
      orderBy: { creadoEn: 'desc' },
    });
    res.json(prescripciones);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Prescripciones de un diagnóstico específico
router.get('/diagnostico/:id', async (req, res) => {
  try {
    const prescripciones = await prisma.prescripcion.findMany({
      where: { diagnosticoId: parseInt(req.params.id) },
      include: { medicamento: true, medico: { select: { nombres: true, apellidos: true } } },
      orderBy: { creadoEn: 'desc' },
    });
    res.json(prescripciones);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Crear prescripción
router.post('/', requiereRol('ADMIN', 'MEDICO'), async (req, res) => {
  try {
    const { diagnosticoId, medicoId, medicamentoId, dosis, frecuencia, duracionDias, cantidad, instrucciones } = req.body;

    if (!diagnosticoId || !medicoId || !medicamentoId || !dosis || !frecuencia || !duracionDias || !cantidad)
      return res.status(400).json({ error: 'Faltan campos obligatorios.' });

    // Verificar stock del medicamento
    const med = await prisma.medicamento.findUnique({ where: { id: parseInt(medicamentoId) } });
    if (!med)          return res.status(404).json({ error: 'Medicamento no encontrado.' });
    if (!med.activo)   return res.status(400).json({ error: 'Medicamento inactivo.' });
    if (med.stockActual < cantidad) 
      return res.status(400).json({ error: `Stock insuficiente. Disponible: ${med.stockActual}, solicitado: ${cantidad}` });

    // Crear prescripción
    const prescripcion = await prisma.prescripcion.create({
      data: {
        diagnosticoId: parseInt(diagnosticoId),
        medicoId:      parseInt(medicoId),
        medicamentoId: parseInt(medicamentoId),
        dosis,
        frecuencia,
        duracionDias:  parseInt(duracionDias),
        cantidad:      parseInt(cantidad),
        instrucciones: instrucciones || null,
      },
      include: {
        medicamento: true,
        medico:      { select: { nombres: true, apellidos: true } },
      },
    });

    // Decrementar stock del medicamento
    await prisma.medicamento.update({
      where: { id: parseInt(medicamentoId) },
      data: { stockActual: { decrement: parseInt(cantidad) } },
    });

    res.status(201).json(prescripcion);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;