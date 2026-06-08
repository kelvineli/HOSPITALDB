// Controlador de Autenticación
// Login con bcrypt + JWT
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/prisma.js';
import { logger } from '../utils/logger.js';

// Login 
export const login = async (req, res) => {
  const { username, password } = req.body;

  // Validación básica (prevención de inyección a nivel de app)
  if (!username || !password) {
    return res.status(400).json({ error: 'Usuario y contraseña requeridos.' });
  }

  try {
    // Prisma usa queries parametrizadas → inmune a SQL Injection
    const usuario = await prisma.usuarioSistema.findUnique({
      where: { username },
    });

    // Verificación con bcrypt (timing-safe, evita timing attacks)
    const passwordValida = usuario
      ? await bcrypt.compare(password, usuario.passwordHash)
      : false;

    if (!usuario || !passwordValida || !usuario.activo) {
      // Registrar intento fallido
      if (usuario) {
        await prisma.auditoriaAcceso.create({
          data: {
            usuarioId: usuario.id,
            accion: 'LOGIN',
            ipOrigen: req.ip,
            exitoso: false,
            detalle: 'Contraseña incorrecta',
          },
        });
      }
      logger.warn(`Login fallido para usuario: ${username} desde ${req.ip}`);
      // Mensaje genérico para no revelar si el usuario existe
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    // Generar JWT
    const token = jwt.sign(
      { id: usuario.id, username: usuario.username, rol: usuario.rol },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    // Actualizar último acceso
    await prisma.usuarioSistema.update({
      where: { id: usuario.id },
      data: { ultimoAcceso: new Date() },
    });

    // Registrar login exitoso en auditoría
    await prisma.auditoriaAcceso.create({
      data: {
        usuarioId: usuario.id,
        accion: 'LOGIN',
        ipOrigen: req.ip,
        exitoso: true,
      },
    });

    logger.info(`Login exitoso: ${username} (${usuario.rol})`);

    res.json({
      token,
      usuario: {
        id:       usuario.id,
        username: usuario.username,
        rol:      usuario.rol,
      },
    });
  } catch (err) {
    logger.error(`Error en login: ${err.message}`);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
};

// Registrar nuevo usuario (solo ADMIN)
export const registrarUsuario = async (req, res) => {
  const { username, password, rol } = req.body;

  if (!username || !password || !rol) {
    return res.status(400).json({ error: 'Todos los campos son requeridos.' });
  }

  try {
    // Hash de la contraseña con bcrypt (salt rounds: 12)
    const passwordHash = await bcrypt.hash(password, 12);

    const nuevoUsuario = await prisma.usuarioSistema.create({
      data: { username, passwordHash, rol },
      select: { id: true, username: true, rol: true, creadoEn: true },
    });

    logger.info(`Usuario creado: ${username} con rol ${rol} por admin ${req.usuario.username}`);
    res.status(201).json(nuevoUsuario);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'El nombre de usuario ya existe.' });
    }
    logger.error(`Error al crear usuario: ${err.message}`);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
};

// Logout (registrar en auditoría)
export const logout = async (req, res) => {
  try {
    await prisma.auditoriaAcceso.create({
      data: {
        usuarioId: req.usuario.id,
        accion: 'LOGOUT',
        ipOrigen: req.ip,
        exitoso: true,
      },
    });
    res.json({ message: 'Sesión cerrada correctamente.' });
  } catch (err) {
    res.status(500).json({ error: 'Error al cerrar sesión.' });
  }
};

// Perfil del usuario autenticado 
export const perfil = async (req, res) => {
  try {
    const usuario = await prisma.usuarioSistema.findUnique({
      where: { id: req.usuario.id },
      select: {
        id: true, username: true, rol: true,
        ultimoAcceso: true, creadoEn: true,
        medico: {
          select: { nombres: true, apellidos: true, especialidad: true }
        },
        enfermero: {
          select: { nombres: true, apellidos: true }
        },
      },
    });
    res.json(usuario);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener perfil.' });
  }
};
