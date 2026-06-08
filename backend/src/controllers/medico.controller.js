// Controlador de Médicos — HospitalDB
// Transacciones ACID + validaciones + cifrado DPI + usuario vinculado
import prisma from '../config/prisma.js';
import { logger } from '../utils/logger.js';
import { cifrarDPI, descifrarDPI } from '../utils/crypto.js';
import { validarCrearMedico, validarActualizarMedico } from '../utils/validadores.js';
import bcrypt from 'bcryptjs';

// Listar médicos
export const listarMedicos = async (req, res) => {
  try {
    const medicos = await prisma.medico.findMany({
      where: { activo: true },
      select: {
        id: true,
        nombres: true,
        apellidos: true,
        especialidad: true,
        numeroColegiado: true,
        email: true,
        telefono: true,
        usuario: { select: { username: true } },
      },
      orderBy: { apellidos: 'asc' },
    });

    res.json(medicos);
  } catch (err) {
    logger.error(`Error al listar médicos: ${err.message}`);
    res.status(500).json({ error: 'Error al obtener médicos.' });
  }
};

// Obtener médico por ID
export const obtenerMedico = async (req, res) => {
  const { id } = req.params;
  try {
    const medico = await prisma.medico.findFirst({
      where: { id: parseInt(id), activo: true },
      include: {
        usuario: { select: { id: true, username: true } },
        citas: {
          orderBy: { fechaHora: 'desc' },
          take: 10,
          include: {
            paciente: { select: { nombres: true, apellidos: true } },
          },
        },
      },
    });

    if (!medico) return res.status(404).json({ error: 'Médico no encontrado.' });

    // Descifrar DPI solo para ADMIN
    if (req.usuario.rol === 'ADMIN') {
      medico.dpi = descifrarDPI(medico.dpiCifrado);
    }
    delete medico.dpiCifrado;

    res.json(medico);
  } catch (err) {
    logger.error(`Error al obtener médico ${id}: ${err.message}`);
    res.status(500).json({ error: 'Error al obtener médico.' });
  }
};

// Crear médico con usuario
export const crearMedico = async (req, res) => {
  const { dpi, nombres, apellidos, especialidad, numeroColegiado, email, telefono, username, password } = req.body;

  try {
    const validacion = await validarCrearMedico({ dpi, nombres, apellidos, especialidad, numeroColegiado, email, username, password });

    if (!validacion.valido) {
      return res.status(400).json({ error: 'Error de validación', detalles: validacion.errores });
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Crear usuario primero
      const passwordHash = await bcrypt.hash(password, 12);
      const usuario = await tx.usuarioSistema.create({
        data: {
          username: username.trim().toLowerCase(),
          passwordHash,
          rol: 'MEDICO',
          activo: true,
        },
      });

      // 2. Crear médico vinculado al usuario
      const dpiCifrado = cifrarDPI(dpi);
      const medico = await tx.medico.create({
        data: {
          usuarioId: usuario.id,
          dpiCifrado,
          nombres: nombres.trim(),
          apellidos: apellidos.trim(),
          especialidad: especialidad.trim(),
          numeroColegiado: numeroColegiado.trim().toUpperCase(),
          email: email.toLowerCase().trim(),
          telefono: telefono?.replace(/[^\d]/g, '') || null,
        },
        select: {
          id: true,
          nombres: true,
          apellidos: true,
          especialidad: true,
          numeroColegiado: true,
          email: true,
          usuario: { select: { username: true } },
        },
      });

      // 3. Auditar creación
      await tx.auditoriaAcceso.create({
        data: {
          usuarioId: req.usuario.id,
          accion: 'CREATE',
          tabla: 'medico',
          registroId: medico.id,
          ipOrigen: req.ip,
          exitoso: true,
          detalle: `Médico creado: ${nombres.trim()} ${apellidos.trim()} - Usuario: ${username}`,
        },
      });

      return medico;
    });

    logger.info(`Médico creado: ID ${result.id} por ${req.usuario.username}`);
    res.status(201).json(result);
  } catch (err) {
    if (err.code === 'P2002') {
      const campo = err.meta?.target?.[0];
      if (campo === 'username') {
        return res.status(409).json({ error: 'Error de validación', detalles: ['El usuario ya existe.'] });
      } else if (campo === 'email') {
        return res.status(409).json({ error: 'Error de validación', detalles: ['El email ya está registrado.'] });
      } else if (campo === 'numeroColegiado') {
        return res.status(409).json({ error: 'Error de validación', detalles: ['El número colegiado ya existe.'] });
      }
    }
    logger.error(`Error al crear médico: ${err.message}`);
    res.status(500).json({ error: 'Error interno al crear médico.' });
  }
};

// Actualizar médico
export const actualizarMedico = async (req, res) => {
  const { id } = req.params;
  const { nombres, apellidos, especialidad, email, telefono } = req.body;

  try {
    const validacion = await validarActualizarMedico({ nombres, apellidos, especialidad, email }, parseInt(id));

    if (!validacion.valido) {
      return res.status(400).json({ error: 'Error de validación', detalles: validacion.errores });
    }

    const medico = await prisma.$transaction(async (tx) => {
      const existente = await tx.medico.findFirst({
        where: { id: parseInt(id), activo: true },
      });
      if (!existente) throw Object.assign(new Error('Médico no encontrado.'), { status: 404 });

      const dataActualizar = {};
      if (nombres !== undefined) dataActualizar.nombres = nombres.trim();
      if (apellidos !== undefined) dataActualizar.apellidos = apellidos.trim();
      if (especialidad !== undefined) dataActualizar.especialidad = especialidad.trim();
      if (email !== undefined) dataActualizar.email = email.toLowerCase().trim();
      if (telefono !== undefined) dataActualizar.telefono = telefono?.replace(/[^\d]/g, '') || null;

      const actualizado = await tx.medico.update({
        where: { id: parseInt(id) },
        data: dataActualizar,
        select: {
          id: true,
          nombres: true,
          apellidos: true,
          especialidad: true,
          email: true,
          usuario: { select: { username: true } },
        },
      });

      await tx.auditoriaAcceso.create({
        data: {
          usuarioId: req.usuario.id,
          accion: 'UPDATE',
          tabla: 'medico',
          registroId: parseInt(id),
          ipOrigen: req.ip,
          exitoso: true,
        },
      });

      return actualizado;
    });

    res.json(medico);
  } catch (err) {
    if (err.status === 404) return res.status(404).json({ error: err.message });
    if (err.code === 'P2002' && err.meta?.target?.includes('email')) {
      return res.status(409).json({ error: 'Error de validación', detalles: ['El email ya está registrado.'] });
    }
    logger.error(`Error al actualizar médico: ${err.message}`);
    res.status(500).json({ error: 'Error al actualizar médico.' });
  }
};

// Eliminar médico (soft delete)
export const eliminarMedico = async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.$transaction(async (tx) => {
      const existente = await tx.medico.findFirst({
        where: { id: parseInt(id), activo: true },
      });
      if (!existente) throw Object.assign(new Error('Médico no encontrado.'), { status: 404 });

      await tx.medico.update({
        where: { id: parseInt(id) },
        data: { activo: false },
      });

      // También desactivar usuario
      await tx.usuarioSistema.update({
        where: { id: existente.usuarioId },
        data: { activo: false },
      });

      await tx.auditoriaAcceso.create({
        data: {
          usuarioId: req.usuario.id,
          accion: 'DELETE',
          tabla: 'medico',
          registroId: parseInt(id),
          ipOrigen: req.ip,
          exitoso: true,
          detalle: 'Eliminación lógica — registro conservado en BD',
        },
      });
    });

    res.json({ message: 'Médico desactivado correctamente.' });
  } catch (err) {
    if (err.status === 404) return res.status(404).json({ error: err.message });
    logger.error(`Error al eliminar médico: ${err.message}`);
    res.status(500).json({ error: 'Error al eliminar médico.' });
  }
};
