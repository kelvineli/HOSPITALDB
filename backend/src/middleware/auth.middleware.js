// Middleware de Autenticación y Autorización
// JWT + RBAC (Role-Based Access Control)
import jwt from 'jsonwebtoken';
import { logger } from '../utils/logger.js';
import prisma from '../config/prisma.js';

// Verifica el token JWT 
export const verificarToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ error: 'Token de acceso requerido.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = payload; // { id, username, rol }
    next();
  } catch (err) {
    logger.warn(`Token inválido: ${err.message}`);
    return res.status(403).json({ error: 'Token inválido o expirado.' });
  }
};

// Verifica que el usuario tenga alguno de los roles permitidos
export const requiereRol = (...rolesPermitidos) => {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({ error: 'No autenticado.' });
    }
    if (!rolesPermitidos.includes(req.usuario.rol)) {
      logger.warn(
        `Acceso denegado: usuario ${req.usuario.username} (${req.usuario.rol}) intentó acceder a recurso restringido para [${rolesPermitidos.join(', ')}]`
      );
      return res.status(403).json({
        error: `Acceso denegado. Se requiere rol: ${rolesPermitidos.join(' o ')}.`,
      });
    }
    next();
  };
};

// Registro de auditoría (middleware opcional por ruta)
export const auditarAccion = (accion, tabla) => {
  return async (req, res, next) => {
    // Guardamos referencia para auditar después de la respuesta
    res.on('finish', async () => {
      if (!req.usuario) return;
      try {
        await prisma.auditoriaAcceso.create({
          data: {
            usuarioId:  req.usuario.id,
            accion,
            tabla,
            registroId: req.params?.id ? parseInt(req.params.id) : null,
            ipOrigen:   req.ip,
            exitoso:    res.statusCode < 400,
            detalle:    `${req.method} ${req.originalUrl} → ${res.statusCode}`,
          },
        });
      } catch (e) {
        logger.error(`Error al auditar: ${e.message}`);
      }
    });
    next();
  };
};
