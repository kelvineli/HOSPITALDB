// routes/reporte.routes.js
// Endpoints para los tableros / Power BI
// El usuario hospitaldb_readonly tiene acceso SELECT a estas vistas
import { Router } from 'express';
import { verificarToken, requiereRol } from '../middleware/auth.middleware.js';
import prisma from '../config/prisma.js';

const router = Router();
router.use(verificarToken, requiereRol('ADMIN'));

// Función para serializar BigInt a JSON
const convertBigIntToNumber = (obj) => {
  if (obj === null || obj === undefined) return obj;
  
  if (typeof obj === 'bigint') {
    return Number(obj);
  }
  
  if (Array.isArray(obj)) {
    return obj.map(convertBigIntToNumber);
  }
  
  if (typeof obj === 'object') {
    const converted = {};
    for (const key in obj) {
      converted[key] = convertBigIntToNumber(obj[key]);
    }
    return converted;
  }
  
  return obj;
};

// Dashboard: resumen general
router.get('/resumen', async (req, res) => {
  const [
    totalPacientes,
    citasHoy,
    ingresosActivos,
    medicamentosStockBajo,
  ] = await prisma.$transaction([
    prisma.paciente.count({ where: { activo: true } }),
    prisma.cita.count({
      where: {
        estado: 'PROGRAMADA',
        fechaHora: {
          gte: new Date(new Date().setHours(0,0,0,0)),
          lte: new Date(new Date().setHours(23,59,59,999)),
        },
      },
    }),
    prisma.ingreso.count({ where: { estado: 'ACTIVO' } }),
    prisma.medicamento.count({
      where: { activo: true, stockActual: { lte: prisma.medicamento.fields.stockMinimo } },
    }),
  ]);

  res.json(convertBigIntToNumber({ totalPacientes, citasHoy, ingresosActivos, medicamentosStockBajo }));
});

// Tablero 1: Citas por mes (últimos 12 meses)
router.get('/citas-por-mes', async (req, res) => {
  // Usamos $queryRaw para aprovechar la vista SQL creada
  const data = await prisma.$queryRaw`
    SELECT anio, mes, estado, total
    FROM vista_bi_citas_mensuales
    ORDER BY anio DESC, mes DESC
    LIMIT 48
  `;
  res.json(convertBigIntToNumber(data));
});

// Tablero 2: Medicamentos más prescritos
router.get('/medicamentos-top', async (req, res) => {
  const data = await prisma.$queryRaw`
    SELECT nombre, presentacion, total_prescripciones, stockActual
    FROM vista_bi_medicamentos_top
    LIMIT 20
  `;
  res.json(convertBigIntToNumber(data));
});

// Tablero 3: Ocupación por área (campo calculado: % ocupación)
router.get('/ocupacion-areas', async (req, res) => {
  const data = await prisma.$queryRaw`
    SELECT area, capacidad, ocupados, porcentaje_ocupacion
    FROM vista_bi_ocupacion_areas
    ORDER BY porcentaje_ocupacion DESC
  `;
  res.json(convertBigIntToNumber(data));
});

// Campo calculado: promedio de edad de pacientes activos
router.get('/edad-promedio', async (req, res) => {
  const data = await prisma.$queryRaw`
    SELECT
      ROUND(AVG(TIMESTAMPDIFF(YEAR, fechaNacimiento, CURDATE())), 1) AS edad_promedio,
      MIN(TIMESTAMPDIFF(YEAR, fechaNacimiento, CURDATE()))           AS edad_minima,
      MAX(TIMESTAMPDIFF(YEAR, fechaNacimiento, CURDATE()))           AS edad_maxima
    FROM paciente
    WHERE activo = TRUE
  `;
  res.json(convertBigIntToNumber(data[0]));
});

export default router;
