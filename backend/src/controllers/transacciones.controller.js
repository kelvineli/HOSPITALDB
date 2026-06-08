// Controlador de Transacciones ACID
// Módulo 5 del proyecto: demuestra las 4 propiedades
import prisma from '../config/prisma.js';
import { logger } from '../utils/logger.js';

/**
 * TRANSACCIÓN 1: Registrar prescripción con control de stock
 *
 * Demuestra ATOMICIDAD:
 *   - Crea la prescripción
 *   - Descuenta el stock del medicamento
 *   - Si el stock es insuficiente → ROLLBACK de ambas operaciones
 *
 * Demuestra CONSISTENCIA:
 *   - La restricción stockActual >= 0 se mantiene siempre
 */
export const prescribirMedicamento = async (req, res) => {
  const { diagnosticoId, medicoId, medicamentoId, dosis, frecuencia, duracionDias, instrucciones } = req.body;

  try {
    const resultado = await prisma.$transaction(async (tx) => {
      // 1. Verificar stock disponible
      const medicamento = await tx.medicamento.findUnique({
        where: { id: parseInt(medicamentoId) },
      });

      if (!medicamento) throw new Error('Medicamento no encontrado.');
      if (medicamento.stockActual < 1) {
        throw new Error(`Sin stock disponible para: ${medicamento.nombre}`);
      }

      // 2. Crear la prescripción
      const prescripcion = await tx.prescripcion.create({
        data: {
          diagnosticoId: parseInt(diagnosticoId),
          medicoId:      parseInt(medicoId),
          medicamentoId: parseInt(medicamentoId),
          dosis, frecuencia,
          duracionDias:  parseInt(duracionDias),
          instrucciones,
        },
      });

      // 3. Descontar stock — si esto falla, la prescripción también se revierte (ATOMICIDAD)
      const medicamentoActualizado = await tx.medicamento.update({
        where: { id: parseInt(medicamentoId) },
        data:  { stockActual: { decrement: 1 } },
      });

      // 4. Alerta si stock llegó al mínimo
      const alertaStock = medicamentoActualizado.stockActual <= medicamentoActualizado.stockMinimo;

      return { prescripcion, stockRestante: medicamentoActualizado.stockActual, alertaStock };
    });

    logger.info(`Prescripción creada: ID ${resultado.prescripcion.id}`);
    res.status(201).json({
      ...resultado,
      message: resultado.alertaStock
        ? '⚠️ Prescripción creada. Stock bajo mínimo.'
        : 'Prescripción creada exitosamente.',
    });
  } catch (err) {
    // ROLLBACK automático de Prisma si cualquier operación falla
    logger.error(`Error en prescripción (ROLLBACK): ${err.message}`);
    res.status(400).json({ error: err.message });
  }
};

/**
 * TRANSACCIÓN 2: Ingreso hospitalario
 *
 * Demuestra CONSISTENCIA:
 *   - Verifica capacidad del área antes de ingresar
 *   - Verifica que el paciente no tenga ingreso activo
 */
export const registrarIngreso = async (req, res) => {
  const { pacienteId, areaId, motivoIngreso, cama } = req.body;

  try {
    const ingreso = await prisma.$transaction(async (tx) => {
      // Verificar que el área existe y tiene capacidad
      const area = await tx.areaHospital.findUnique({ where: { id: parseInt(areaId) } });
      if (!area) throw new Error('Área hospitalaria no encontrada.');

      const ocupacionActual = await tx.ingreso.count({
        where: { areaId: parseInt(areaId), estado: 'ACTIVO' },
      });
      if (ocupacionActual >= area.capacidad) {
        throw new Error(`Área "${area.nombre}" sin capacidad disponible (${ocupacionActual}/${area.capacidad}).`);
      }

      // Verificar que el paciente no tenga otro ingreso activo
      const ingresoActivo = await tx.ingreso.findFirst({
        where: { pacienteId: parseInt(pacienteId), estado: 'ACTIVO' },
      });
      if (ingresoActivo) {
        throw new Error('El paciente ya tiene un ingreso activo.');
      }

      return await tx.ingreso.create({
        data: {
          pacienteId: parseInt(pacienteId),
          areaId:     parseInt(areaId),
          motivoIngreso, cama,
        },
        include: {
          paciente: { select: { nombres: true, apellidos: true } },
          area:     { select: { nombre: true } },
        },
      });
    });

    logger.info(`Ingreso registrado: ID ${ingreso.id}`);
    res.status(201).json(ingreso);
  } catch (err) {
    logger.error(`Error en ingreso (ROLLBACK): ${err.message}`);
    res.status(400).json({ error: err.message });
  }
};

/**
 * TRANSACCIÓN 3: Alta hospitalaria
 *
 * Demuestra DURABILIDAD:
 *   - El cambio persiste incluso si hay un fallo posterior
 *   - Actualiza ingreso + crea registro histórico en la misma TX
 */
export const darAltaPaciente = async (req, res) => {
  const { ingresoId } = req.params;
  const { estado = 'ALTA' } = req.body; // ALTA, TRASLADO, FALLECIDO

  try {
    const resultado = await prisma.$transaction(async (tx) => {
      const ingreso = await tx.ingreso.findUnique({ where: { id: parseInt(ingresoId) } });
      if (!ingreso) throw new Error('Ingreso no encontrado.');
      if (ingreso.estado !== 'ACTIVO') throw new Error('El ingreso ya fue cerrado.');

      // Actualizar ingreso
      const ingresoActualizado = await tx.ingreso.update({
        where: { id: parseInt(ingresoId) },
        data:  { estado, fechaEgreso: new Date() },
        include: {
          paciente: { select: { nombres: true, apellidos: true } },
          area:     { select: { nombre: true } },
        },
      });

      // Auditar el alta
      await tx.auditoriaAcceso.create({
        data: {
          usuarioId:  req.usuario.id,
          accion:     'ALTA_PACIENTE',
          tabla:      'ingreso',
          registroId: parseInt(ingresoId),
          ipOrigen:   req.ip,
          exitoso:    true,
          detalle:    `Alta tipo: ${estado}`,
        },
      });

      return ingresoActualizado;
    });

    logger.info(`Alta registrada: Ingreso ID ${ingresoId}, estado: ${estado}`);
    res.json({ message: 'Alta registrada correctamente.', ingreso: resultado });
  } catch (err) {
    logger.error(`Error en alta (ROLLBACK): ${err.message}`);
    res.status(400).json({ error: err.message });
  }
};

/**
 * TRANSACCIÓN 4: Cancelar cita y liberar agenda
 *
 * Demuestra AISLAMIENTO (nivel READ COMMITTED por defecto en MySQL):
 *   - Dos usuarios no pueden cancelar la misma cita simultáneamente
 */
export const cancelarCita = async (req, res) => {
  const { citaId } = req.params;

  try {
    const cita = await prisma.$transaction(async (tx) => {
      const citaActual = await tx.cita.findUnique({ where: { id: parseInt(citaId) } });

      if (!citaActual) throw new Error('Cita no encontrada.');
      if (citaActual.estado !== 'PROGRAMADA') {
        throw new Error(`No se puede cancelar una cita en estado: ${citaActual.estado}`);
      }

      return await tx.cita.update({
        where: { id: parseInt(citaId) },
        data:  { estado: 'CANCELADA' },
        include: {
          paciente: { select: { nombres: true, apellidos: true } },
          medico:   { select: { nombres: true, apellidos: true } },
        },
      });
    });

    res.json({ message: 'Cita cancelada.', cita });
  } catch (err) {
    logger.error(`Error al cancelar cita: ${err.message}`);
    res.status(400).json({ error: err.message });
  }
};
