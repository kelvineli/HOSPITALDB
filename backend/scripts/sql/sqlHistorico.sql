-- ============================================================
-- HospitalDB - Carga Masiva y SELECT INTO
-- Módulo 3: SELECT INTO para tabla histórica
-- ============================================================

USE hospitaldb;

-- ─────────────────────────────────────────────────────────────
-- SELECT INTO: Crear tabla histórica de citas del año anterior
-- Cumple el requisito de SELECT INTO del módulo 3
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS historico_citas_2024
SELECT
  c.id,
  c.fechaHora,
  c.estado,
  c.motivo,
  CONCAT(p.nombres, ' ', p.apellidos) AS paciente,
  CONCAT(m.nombres, ' ', m.apellidos) AS medico,
  m.especialidad,
  d.descripcion                        AS diagnostico,
  d.codigoCIE10
FROM cita c
  JOIN paciente p ON c.pacienteId = p.id
  JOIN medico m   ON c.medicoId   = m.id
  LEFT JOIN diagnostico d ON d.citaId = c.id
WHERE YEAR(c.fechaHora) = 2024;

-- Agregar índice para consultas eficientes en el histórico
ALTER TABLE historico_citas_2024
  ADD PRIMARY KEY (id),
  ADD INDEX idx_hist_fecha (fechaHora),
  ADD INDEX idx_hist_estado (estado);

-- Verificar resultados
SELECT
  estado,
  COUNT(*) AS total
FROM historico_citas_2024
GROUP BY estado;

-- ─────────────────────────────────────────────────────────────
-- Tabla de respaldo de stock de medicamentos
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS historico_stock_medicamentos
SELECT
  m.id,
  m.nombre,
  m.stockActual,
  m.stockMinimo,
  NOW() AS fecha_snapshot
FROM medicamento m
WHERE m.activo = TRUE;

SELECT * FROM historico_stock_medicamentos;
