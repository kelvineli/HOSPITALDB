// HospitalDB - Servidor Principal
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { logger } from './utils/logger.js';

// Rutas
import authRoutes from './routes/auth.routes.js';
import pacienteRoutes from './routes/paciente.routes.js';
import citaRoutes from './routes/cita.routes.js';
import medicoRoutes from './routes/medico.routes.js';
import enfermeroRoutes from './routes/enfermero.routes.js';
import medicamentoRoutes from './routes/medicamento.routes.js';
import ingresoRoutes from './routes/ingreso.routes.js';
import prescripcionRoutes from './routes/prescripcion.routes.js';
import adminRoutes from './routes/admin.routes.js';
import reporteRoutes from './routes/reporte.routes.js';
import diagnosticoRoutes from './routes/diagnostico.routes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Seguridad HTTP
app.use(helmet());

// CORS
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? 'https://mi-hospital.com'
    : 'http://localhost:5173',
  credentials: true,
}));

// Rate Limiting (prevención de ataques) 
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 100,
  message: { error: 'Demasiadas solicitudes. Intente más tarde.' },
});
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // máximo 10 intentos de login por ventana
  message: { error: 'Demasiados intentos de inicio de sesión.' },
});
app.use('/api/', limiter);
app.use('/api/auth/login', loginLimiter);

// Body Parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging HTTP 
app.use(morgan('combined', {
  stream: { write: (msg) => logger.http(msg.trim()) }
}));

// Rutas 
app.use('/api/auth',          authRoutes);
app.use('/api/pacientes',     pacienteRoutes);
app.use('/api/citas',         citaRoutes);
app.use('/api/medicos',       medicoRoutes);
app.use('/api/enfermeros',    enfermeroRoutes);
app.use('/api/medicamentos',  medicamentoRoutes);
app.use('/api/ingresos',      ingresoRoutes);
app.use('/api/prescripciones',prescripcionRoutes);
app.use('/api/admin',         adminRoutes);
app.use('/api/reportes',      reporteRoutes);
app.use('/api/diagnosticos',  diagnosticoRoutes);

// Health check 
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler global 
app.use((err, req, res, next) => {
  logger.error(`${err.status || 500} - ${err.message} - ${req.originalUrl}`);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Error interno del servidor'
      : err.message,
  });
});

app.listen(PORT, () => {
  logger.info(`HospitalDB backend corriendo en http://localhost:${PORT}`);
});

export default app;
