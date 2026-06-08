// Controlador de Pacientes — HospitalDB
// Transacciones ACID + validaciones + cifrado AES + hash de duplicados
import prisma from '../config/prisma.js';
import { logger } from '../utils/logger.js';
import { cifrarDPI, descifrarDPI } from '../utils/crypto.js';
import { validarCrearPaciente, validarActualizarPaciente, generarHashDPI } from '../utils/validadores.js';

// Listar pacientes (paginado) 
export const listarPacientes = async (req, res) => {
  const { page = 1, limit = 20, buscar } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  try {
    const where = {
      activo: true,
      ...(buscar && {
        OR: [
          { nombres:   { contains: buscar } },
          { apellidos: { contains: buscar } },
          { email:     { contains: buscar } },
        ],
      }),
    };

    const [pacientes, total] = await prisma.$transaction([
      prisma.paciente.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: [{ apellidos: 'asc' }, { creadoEn: 'desc' }],
        select: {
          id: true, nombres: true, apellidos: true,
          fechaNacimiento: true, tipoSangre: true,
          telefono: true, email: true, creadoEn: true,
          // dpiCifrado y dpiHash NUNCA se devuelven en listados
        },
      }),
      prisma.paciente.count({ where }),
    ]);

    res.json({ data: pacientes, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    logger.error(`Error al listar pacientes: ${err.message}`);
    res.status(500).json({ error: 'Error al obtener pacientes.' });
  }
};

// Obtener paciente por ID 
export const obtenerPaciente = async (req, res) => {
  const { id } = req.params;
  try {
    const paciente = await prisma.paciente.findFirst({
      where: { id: parseInt(id), activo: true },
      include: {
        citas: {
          orderBy: { fechaHora: 'desc' },
          take: 10,
          include: {
            medico: { select: { nombres: true, apellidos: true, especialidad: true } },
          },
        },
        ingresos: {
          orderBy: { fechaIngreso: 'desc' },
          take: 5,
          include: {
            area: { select: { nombre: true, piso: true } },
          },
        },
        diagnosticos: {
          orderBy: { fechaDx: 'desc' },
          take: 10,
        },
      },
    });

    if (!paciente) return res.status(404).json({ error: 'Paciente no encontrado.' });

    // El DPI descifrado solo lo ven ADMIN y MEDICO
    if (['ADMIN', 'MEDICO'].includes(req.usuario.rol)) {
      paciente.dpi = descifrarDPI(paciente.dpiCifrado);
    }
    // Nunca devolver los campos de cifrado/hash al cliente
    delete paciente.dpiCifrado;
    delete paciente.dpiHash;

    res.json(paciente);
  } catch (err) {
    logger.error(`Error al obtener paciente ${id}: ${err.message}`);
    res.status(500).json({ error: 'Error al obtener paciente.' });
  }
};

// Crear paciente (TRANSACCIÓN ACID) 
export const crearPaciente = async (req, res) => {
  const { dpi, nombres, apellidos, fechaNacimiento, tipoSangre, telefono, email, direccion } = req.body;

  try {
    // PASO 1: Validar todos los campos antes de tocar la BD
    const validacion = await validarCrearPaciente({ dpi, nombres, apellidos, fechaNacimiento, tipoSangre, telefono, email });

    if (!validacion.valido) {
      return res.status(400).json({
        error: 'Error de validación',
        // Devolver todos los errores de una vez para que el frontend los muestre juntos
        detalles: validacion.errores,
      });
    }

    // PASO 2: Transacción — atomicidad garantizada
    // Si cualquier operación falla → ROLLBACK automático de todo
    const result = await prisma.$transaction(async (tx) => {
      // Cifrar DPI con AES-256-CBC (confidencialidad)
      const dpiCifrado = cifrarDPI(dpi);
      // Hash SHA-256 del DPI limpio (para detección de duplicados)
      // Separado del cifrado porque AES usa IV aleatorio → no comparable
      const dpiHash = generarHashDPI(dpi);

      const paciente = await tx.paciente.create({
        data: {
          dpiCifrado,
          dpiHash,
          nombres:          nombres.trim(),
          apellidos:        apellidos.trim(),
          fechaNacimiento:  new Date(fechaNacimiento),
          tipoSangre:       tipoSangre || null,
          telefono:         telefono?.replace(/[^\d]/g, '') || null,
          email:            email?.toLowerCase().trim() || null,
          direccion:        direccion?.trim() || null,
        },
        select: {
          id: true, nombres: true, apellidos: true,
          fechaNacimiento: true, tipoSangre: true,
          telefono: true, email: true, creadoEn: true,
          // dpiCifrado y dpiHash NO se incluyen en la respuesta
        },
      });

      // Auditar la creación dentro de la misma transacción (atomicidad)
      await tx.auditoriaAcceso.create({
        data: {
          usuarioId:  req.usuario.id,
          accion:     'CREATE',
          tabla:      'paciente',
          registroId: paciente.id,
          ipOrigen:   req.ip,
          exitoso:    true,
          detalle:    `Paciente creado: ${nombres.trim()} ${apellidos.trim()}`,
        },
      });

      return paciente;
    });

    logger.info(`Paciente creado: ID ${result.id} por ${req.usuario.username}`);
    res.status(201).json(result);

  } catch (err) {
    // P2002 = violación de constraint UNIQUE (dpiHash duplicado a nivel BD — doble seguridad)
    if (err.code === 'P2002' && err.meta?.target?.includes('dpiHash')) {
      return res.status(409).json({ error: 'Error de validación', detalles: ['Este DPI ya está registrado en el sistema.'] });
    }
    logger.error(`Error al crear paciente: ${err.message}`);
    res.status(500).json({ error: 'Error interno al crear paciente.' });
  }
};

// Actualizar paciente (TRANSACCIÓN ACID)
export const actualizarPaciente = async (req, res) => {
  const { id } = req.params;
  const { nombres, apellidos, tipoSangre, telefono, email, direccion } = req.body;

  try {
    const validacion = await validarActualizarPaciente({ nombres, apellidos, tipoSangre, telefono, email }, parseInt(id));

    if (!validacion.valido) {
      return res.status(400).json({ error: 'Error de validación', detalles: validacion.errores });
    }

    const paciente = await prisma.$transaction(async (tx) => {
      const existente = await tx.paciente.findFirst({ where: { id: parseInt(id), activo: true } });
      if (!existente) throw Object.assign(new Error('Paciente no encontrado.'), { status: 404 });

      // Solo actualizar los campos que se envíen
      const dataActualizar = {};
      if (nombres !== undefined)    dataActualizar.nombres    = nombres.trim();
      if (apellidos !== undefined)  dataActualizar.apellidos  = apellidos.trim();
      if (tipoSangre !== undefined) dataActualizar.tipoSangre = tipoSangre || null;
      if (telefono !== undefined)   dataActualizar.telefono   = telefono?.replace(/[^\d]/g, '') || null;
      if (email !== undefined)      dataActualizar.email      = email?.toLowerCase().trim() || null;
      if (direccion !== undefined)  dataActualizar.direccion  = direccion?.trim() || null;

      const actualizado = await tx.paciente.update({
        where: { id: parseInt(id) },
        data: dataActualizar,
        select: { id: true, nombres: true, apellidos: true, tipoSangre: true, telefono: true, email: true },
      });

      await tx.auditoriaAcceso.create({
        data: {
          usuarioId: req.usuario.id, accion: 'UPDATE', tabla: 'paciente',
          registroId: parseInt(id), ipOrigen: req.ip, exitoso: true,
        },
      });

      return actualizado;
    });

    res.json(paciente);
  } catch (err) {
    if (err.status === 404) return res.status(404).json({ error: err.message });
    logger.error(`Error al actualizar paciente: ${err.message}`);
    res.status(500).json({ error: 'Error al actualizar paciente.' });
  }
};

// Eliminación lógica (soft delete) 
export const eliminarPaciente = async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.$transaction(async (tx) => {
      const existente = await tx.paciente.findFirst({ where: { id: parseInt(id), activo: true } });
      if (!existente) throw Object.assign(new Error('Paciente no encontrado.'), { status: 404 });

      await tx.paciente.update({ where: { id: parseInt(id) }, data: { activo: false } });

      await tx.auditoriaAcceso.create({
        data: {
          usuarioId: req.usuario.id, accion: 'DELETE', tabla: 'paciente',
          registroId: parseInt(id), ipOrigen: req.ip, exitoso: true,
          detalle: 'Eliminación lógica — registro conservado en BD',
        },
      });
    });

    res.json({ message: 'Paciente desactivado correctamente.' });
  } catch (err) {
    if (err.status === 404) return res.status(404).json({ error: err.message });
    logger.error(`Error al eliminar paciente: ${err.message}`);
    res.status(500).json({ error: 'Error al eliminar paciente.' });
  }
};
