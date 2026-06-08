// Controlador de Enfermeros — HospitalDB
// Transacciones ACID + validaciones + cifrado DPI + usuario vinculado
import prisma from '../config/prisma.js';
import { logger } from '../utils/logger.js';
import { cifrarDPI, descifrarDPI } from '../utils/crypto.js';
import { validarCrearEnfermero, validarActualizarEnfermero } from '../utils/validadores.js';
import bcrypt from 'bcryptjs';

// Listar enfermeros
export const listarEnfermeros = async (req, res) => {
  const { areaId } = req.query;
  const where = { activo: true };
  if (areaId) where.areaId = parseInt(areaId);

  try {
    const enfermeros = await prisma.enfermero.findMany({
      where,
      select: {
        id: true,
        nombres: true,
        apellidos: true,
        turno: true,
        areaId: true,
        area: { select: { nombre: true } },
        usuario: { select: { username: true } },
      },
      orderBy: { apellidos: 'asc' },
    });

    res.json(enfermeros);
  } catch (err) {
    logger.error(`Error al listar enfermeros: ${err.message}`);
    res.status(500).json({ error: 'Error al obtener enfermeros.' });
  }
};

// Obtener enfermero por ID
export const obtenerEnfermero = async (req, res) => {
  const { id } = req.params;
  try {
    const enfermero = await prisma.enfermero.findFirst({
      where: { id: parseInt(id), activo: true },
      include: {
        usuario: { select: { id: true, username: true } },
        area: { select: { id: true, nombre: true, piso: true } },
      },
    });

    if (!enfermero) return res.status(404).json({ error: 'Enfermero no encontrado.' });

    // Descifrar DPI solo para ADMIN
    if (req.usuario.rol === 'ADMIN') {
      enfermero.dpi = descifrarDPI(enfermero.dpiCifrado);
    }
    delete enfermero.dpiCifrado;

    res.json(enfermero);
  } catch (err) {
    logger.error(`Error al obtener enfermero ${id}: ${err.message}`);
    res.status(500).json({ error: 'Error al obtener enfermero.' });
  }
};

// Crear enfermero con usuario
export const crearEnfermero = async (req, res) => {
  const { dpi, nombres, apellidos, areaId, turno, username, password } = req.body;

  try {
    const validacion = await validarCrearEnfermero({ dpi, nombres, apellidos, areaId, turno, username, password });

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
          rol: 'ENFERMERO',
          activo: true,
        },
      });

      // 2. Crear enfermero vinculado al usuario
      const dpiCifrado = cifrarDPI(dpi);
      const enfermero = await tx.enfermero.create({
        data: {
          usuarioId: usuario.id,
          dpiCifrado,
          nombres: nombres.trim(),
          apellidos: apellidos.trim(),
          areaId: parseInt(areaId),
          turno: turno.trim().toUpperCase(),
        },
        select: {
          id: true,
          nombres: true,
          apellidos: true,
          turno: true,
          areaId: true,
          area: { select: { nombre: true } },
          usuario: { select: { username: true } },
        },
      });

      // 3. Auditar creación
      await tx.auditoriaAcceso.create({
        data: {
          usuarioId: req.usuario.id,
          accion: 'CREATE',
          tabla: 'enfermero',
          registroId: enfermero.id,
          ipOrigen: req.ip,
          exitoso: true,
          detalle: `Enfermero creado: ${nombres.trim()} ${apellidos.trim()} - Usuario: ${username}`,
        },
      });

      return enfermero;
    });

    logger.info(`Enfermero creado: ID ${result.id} por ${req.usuario.username}`);
    res.status(201).json(result);
  } catch (err) {
    if (err.code === 'P2002' && err.meta?.target?.includes('username')) {
      return res.status(409).json({ error: 'Error de validación', detalles: ['El usuario ya existe.'] });
    }
    logger.error(`Error al crear enfermero: ${err.message}`);
    res.status(500).json({ error: 'Error interno al crear enfermero.' });
  }
};

// Actualizar enfermero
export const actualizarEnfermero = async (req, res) => {
  const { id } = req.params;
  const { nombres, apellidos, areaId, turno } = req.body;

  try {
    const validacion = await validarActualizarEnfermero({ nombres, apellidos, areaId, turno }, parseInt(id));

    if (!validacion.valido) {
      return res.status(400).json({ error: 'Error de validación', detalles: validacion.errores });
    }

    const enfermero = await prisma.$transaction(async (tx) => {
      const existente = await tx.enfermero.findFirst({
        where: { id: parseInt(id), activo: true },
      });
      if (!existente) throw Object.assign(new Error('Enfermero no encontrado.'), { status: 404 });

      const dataActualizar = {};
      if (nombres !== undefined) dataActualizar.nombres = nombres.trim();
      if (apellidos !== undefined) dataActualizar.apellidos = apellidos.trim();
      if (areaId !== undefined) dataActualizar.areaId = parseInt(areaId);
      if (turno !== undefined) dataActualizar.turno = turno.trim().toUpperCase();

      const actualizado = await tx.enfermero.update({
        where: { id: parseInt(id) },
        data: dataActualizar,
        select: {
          id: true,
          nombres: true,
          apellidos: true,
          turno: true,
          area: { select: { nombre: true } },
          usuario: { select: { username: true } },
        },
      });

      await tx.auditoriaAcceso.create({
        data: {
          usuarioId: req.usuario.id,
          accion: 'UPDATE',
          tabla: 'enfermero',
          registroId: parseInt(id),
          ipOrigen: req.ip,
          exitoso: true,
        },
      });

      return actualizado;
    });

    res.json(enfermero);
  } catch (err) {
    if (err.status === 404) return res.status(404).json({ error: err.message });
    logger.error(`Error al actualizar enfermero: ${err.message}`);
    res.status(500).json({ error: 'Error al actualizar enfermero.' });
  }
};

// Eliminar enfermero (soft delete)
export const eliminarEnfermero = async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.$transaction(async (tx) => {
      const existente = await tx.enfermero.findFirst({
        where: { id: parseInt(id), activo: true },
      });
      if (!existente) throw Object.assign(new Error('Enfermero no encontrado.'), { status: 404 });

      await tx.enfermero.update({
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
          tabla: 'enfermero',
          registroId: parseInt(id),
          ipOrigen: req.ip,
          exitoso: true,
          detalle: 'Eliminación lógica — registro conservado en BD',
        },
      });
    });

    res.json({ message: 'Enfermero desactivado correctamente.' });
  } catch (err) {
    if (err.status === 404) return res.status(404).json({ error: err.message });
    logger.error(`Error al eliminar enfermero: ${err.message}`);
    res.status(500).json({ error: 'Error al eliminar enfermero.' });
  }
};
