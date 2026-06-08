-- HospitalDB — Script MySQL
-- 1. CREACIÓN DE LA BASE DE DATOS, TABLAS Y OTROS

CREATE DATABASE IF NOT EXISTS hospitaldb
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE hospitaldb;

-- MÓDULO: USUARIOS Y SEGURIDAD ------------------------------
CREATE TABLE usuario_sistema (
  id              INT           NOT NULL AUTO_INCREMENT,
  username        VARCHAR(50)   NOT NULL,
  passwordHash   VARCHAR(255)  NOT NULL COMMENT 'Hasheada con bcrypt',
  rol             ENUM('ADMIN','MEDICO','ENFERMERO','RECEPCIONISTA') NOT NULL,
  activo          TINYINT(1)    NOT NULL DEFAULT 1,
  ultimoAcceso   DATETIME      NULL,
  creadoEn       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizadoEn  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_usuario_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- MÓDULO: ESTRUCTURA HOSPITALARIA ------------------------------
CREATE TABLE area_hospital (
  id          INT          NOT NULL AUTO_INCREMENT,
  nombre      VARCHAR(100) NOT NULL,
  descripcion TEXT         NULL,
  capacidad   INT          NOT NULL,
  piso        INT          NOT NULL,
  activa      TINYINT(1)   NOT NULL DEFAULT 1,
  creadoEn   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- MÓDULO: PERSONAL MÉDICO ------------------------------
CREATE TABLE medico (
  id               INT          NOT NULL AUTO_INCREMENT,
  usuarioId       INT          NOT NULL,
  dpiCifrado      VARCHAR(255) NOT NULL COMMENT 'Cifrado con AES_ENCRYPT',
  nombres          VARCHAR(100) NOT NULL,
  apellidos        VARCHAR(100) NOT NULL,
  especialidad     VARCHAR(100) NOT NULL,
  numeroColegiado VARCHAR(20)  NOT NULL,
  telefono         VARCHAR(15)  NULL,
  email            VARCHAR(100) NOT NULL,
  activo           TINYINT(1)   NOT NULL DEFAULT 1,
  creadoEn        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizadoEn   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_medico_usuario    (usuarioId),
  UNIQUE KEY uq_medico_colegiado  (numeroColegiado),
  UNIQUE KEY uq_medico_email      (email),
  CONSTRAINT fk_medico_usuario
    FOREIGN KEY (usuarioId) REFERENCES usuario_sistema (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE enfermero (
  id             INT         NOT NULL AUTO_INCREMENT,
  usuarioId     INT         NOT NULL,
  dpiCifrado    VARCHAR(255) NOT NULL COMMENT 'Cifrado con AES_ENCRYPT',
  nombres        VARCHAR(100) NOT NULL,
  apellidos      VARCHAR(100) NOT NULL,
  areaId        INT          NOT NULL,
  turno          VARCHAR(20)  NOT NULL COMMENT 'MAÑANA | TARDE | NOCHE',
  activo         TINYINT(1)   NOT NULL DEFAULT 1,
  creadoEn      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizadoEn DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_enfermero_usuario (usuarioId),
  CONSTRAINT fk_enfermero_usuario
    FOREIGN KEY (usuarioId) REFERENCES usuario_sistema (id),
  CONSTRAINT fk_enfermero_area
    FOREIGN KEY (areaId)    REFERENCES area_hospital (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- MÓDULO: AUDITORÍA ------------------------------
CREATE TABLE auditoria_acceso (
  id          INT          NOT NULL AUTO_INCREMENT,
  usuarioId  INT          NOT NULL,
  accion      VARCHAR(100) NOT NULL COMMENT 'LOGIN, LOGOUT, CREATE, UPDATE, DELETE',
  tabla       VARCHAR(50)  NULL,
  registroId INT          NULL,
  ipOrigen   VARCHAR(45)  NULL,
  exitoso     TINYINT(1)   NOT NULL,
  detalle     TEXT         NULL,
  creadoEn   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  CONSTRAINT fk_auditoria_usuario
    FOREIGN KEY (usuarioId) REFERENCES usuario_sistema (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- MÓDULO: PACIENTES ------------------------------
CREATE TABLE paciente (
  id               INT          NOT NULL AUTO_INCREMENT,
  dpiCifrado      VARCHAR(255) NOT NULL COMMENT 'Cifrado con AES_ENCRYPT — campo sensible',
  dpiHash       VARCHAR(64)  NOT NULL COMMENT 'Hash del DPI',
  nombres          VARCHAR(100) NOT NULL,
  apellidos        VARCHAR(100) NOT NULL,
  fechaNacimiento DATE         NOT NULL,
  tipoSangre      ENUM('A_POS','A_NEG','B_POS','B_NEG','AB_POS','AB_NEG','O_POS','O_NEG') NULL,
  telefono         VARCHAR(15)  NULL,
  email            VARCHAR(100) NULL,
  direccion        TEXT         NULL,
  activo           TINYINT(1)   NOT NULL DEFAULT 1 COMMENT 'Eliminación lógica',
  creadoEn        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizadoEn   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id)
  
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- MÓDULO: CITAS ------------------------------
CREATE TABLE cita (
  id             INT          NOT NULL AUTO_INCREMENT,
  pacienteId    INT          NOT NULL,
  medicoId      INT          NOT NULL,
  fechaHora     DATETIME     NOT NULL,
  motivo         TEXT         NOT NULL,
  estado         ENUM('PROGRAMADA','COMPLETADA','CANCELADA','NO_ASISTIO') NOT NULL DEFAULT 'PROGRAMADA',
  notas          TEXT         NULL,
  creadoEn      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizadoEn DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  CONSTRAINT fk_cita_paciente
    FOREIGN KEY (pacienteId) REFERENCES paciente (id),
  CONSTRAINT fk_cita_medico
    FOREIGN KEY (medicoId)   REFERENCES medico (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- MÓDULO: DIAGNÓSTICOS ------------------------------
CREATE TABLE diagnostico (
  id           INT          NOT NULL AUTO_INCREMENT,
  pacienteId  INT          NOT NULL,
  citaId      INT          NOT NULL,
  descripcion  TEXT         NOT NULL COMMENT 'Dato sensible — manejar con vista de seguridad',
  codigoCIE10 VARCHAR(10)  NULL,
  fechaDx     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  creadoEn    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_diagnostico_cita (citaId),
  CONSTRAINT fk_diagnostico_paciente
    FOREIGN KEY (pacienteId) REFERENCES paciente (id),
  CONSTRAINT fk_diagnostico_cita
    FOREIGN KEY (citaId)     REFERENCES cita (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- MÓDULO: MEDICAMENTOS Y PRESCRIPCIONES ------------------------------
CREATE TABLE medicamento (
  id              INT            NOT NULL AUTO_INCREMENT,
  nombre          VARCHAR(150)   NOT NULL,
  nombreGenerico VARCHAR(150)   NOT NULL,
  presentacion    VARCHAR(100)   NOT NULL COMMENT 'tabletas, jarabe, inyectable…',
  concentracion   VARCHAR(50)    NOT NULL,
  stockActual    INT            NOT NULL DEFAULT 0,
  stockMinimo    INT            NOT NULL DEFAULT 10,
  precioUnitario DECIMAL(10,2)  NOT NULL,
  activo          TINYINT(1)     NOT NULL DEFAULT 1,
  creadoEn       DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizadoEn  DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE prescripcion (
  id              INT          NOT NULL AUTO_INCREMENT,
  diagnosticoId  INT          NOT NULL,
  medicoId       INT          NOT NULL,
  medicamentoId  INT          NOT NULL,
  dosis           VARCHAR(100) NOT NULL,
  frecuencia      VARCHAR(100) NOT NULL,
  duracionDias   INT          NOT NULL,
  instrucciones   TEXT         NULL,
  creadoEn       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  cantidad   INT,

  PRIMARY KEY (id),
  CONSTRAINT fk_prescripcion_diagnostico
    FOREIGN KEY (diagnosticoId) REFERENCES diagnostico (id),
  CONSTRAINT fk_prescripcion_medico
    FOREIGN KEY (medicoId)      REFERENCES medico (id),
  CONSTRAINT fk_prescripcion_medicamento
    FOREIGN KEY (medicamentoId) REFERENCES medicamento (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- MÓDULO: INGRESOS HOSPITALARIOS ------------------------------
CREATE TABLE ingreso (
  id              INT          NOT NULL AUTO_INCREMENT,
  pacienteId     INT          NOT NULL,
  areaId         INT          NOT NULL,
  fechaIngreso   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fechaEgreso    DATETIME     NULL,
  motivoIngreso  TEXT         NOT NULL,
  estado          ENUM('ACTIVO','ALTA','TRASLADO','FALLECIDO') NOT NULL DEFAULT 'ACTIVO',
  cama            VARCHAR(10)  NULL,
  creadoEn       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizadoEn  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  CONSTRAINT fk_ingreso_paciente
    FOREIGN KEY (pacienteId) REFERENCES paciente (id),
  CONSTRAINT fk_ingreso_area
    FOREIGN KEY (areaId)     REFERENCES area_hospital (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- 2. CREACIÓN DE USUARIOS DE BASE DE DATOS
-- Usuario para el backend/aplicación (acceso completo controlado)
CREATE USER IF NOT EXISTS 'hospitaldb_app'@'localhost'
  IDENTIFIED BY 'H0sp!t4l_App#2026';

-- Usuario de solo lectura para Power BI / dashboards
CREATE USER IF NOT EXISTS 'hospitaldb_readonly'@'localhost'
  IDENTIFIED BY 'R3adOnly_BI#2026';

-- Usuario para procesos ETL (carga masiva)
CREATE USER IF NOT EXISTS 'hospitaldb_etl'@'localhost'
  IDENTIFIED BY 'ETL_L04d#2026';

-- Usuario DBA (emergencias / mantenimiento)
CREATE USER IF NOT EXISTS 'hospitaldb_dba'@'localhost'
  IDENTIFIED BY 'DBA_M4st3r#2026';
  
  
-- 3. MODELO RBAC - ROLES Y PRIVILEGIOS
-- Requisito: rol_medico, rol_enfermero, rol_admin + recepcionista

-- Rol administrador: acceso total
CREATE ROLE IF NOT EXISTS 'rol_admin';
GRANT ALL PRIVILEGES ON hospitaldb.* TO 'rol_admin';

-- Rol médico: lectura/escritura en tablas clínicas, sin acceso a usuarios
CREATE ROLE IF NOT EXISTS 'rol_medico';
GRANT SELECT, INSERT, UPDATE ON hospitaldb.paciente TO 'rol_medico';
GRANT SELECT, INSERT, UPDATE ON hospitaldb.cita TO 'rol_medico';
GRANT SELECT, INSERT, UPDATE ON hospitaldb.diagnostico TO 'rol_medico';
GRANT SELECT, INSERT, UPDATE ON hospitaldb.prescripcion TO 'rol_medico';
GRANT SELECT ON hospitaldb.medicamento TO 'rol_medico';
GRANT SELECT ON hospitaldb.area_hospital TO 'rol_medico';
GRANT SELECT ON hospitaldb.ingreso TO 'rol_medico';
-- Sin acceso a: usuario_sistema, auditoria_acceso

-- Rol enfermero: lectura de pacientes e ingresos, no puede diagnosticar
CREATE ROLE IF NOT EXISTS 'rol_enfermero';
GRANT SELECT ON hospitaldb.paciente TO 'rol_enfermero';
GRANT SELECT, UPDATE ON hospitaldb.ingreso TO 'rol_enfermero';
GRANT SELECT ON hospitaldb.cita TO 'rol_enfermero';
GRANT SELECT ON hospitaldb.diagnostico TO 'rol_enfermero';
GRANT SELECT ON hospitaldb.medicamento TO 'rol_enfermero';
GRANT SELECT ON hospitaldb.area_hospital TO 'rol_enfermero';

-- Rol recepcionista: gestión de citas y pacientes, sin acceso clínico sensible
CREATE ROLE IF NOT EXISTS 'rol_recepcionista';
GRANT SELECT, INSERT, UPDATE ON hospitaldb.paciente TO 'rol_recepcionista';
GRANT SELECT, INSERT, UPDATE ON hospitaldb.cita TO 'rol_recepcionista';
GRANT SELECT ON hospitaldb.medico TO 'rol_recepcionista';
GRANT SELECT ON hospitaldb.area_hospital TO 'rol_recepcionista';

-- Rol BI/reportes: solo lectura para dashboards
CREATE ROLE IF NOT EXISTS 'rol_bi';
GRANT SELECT ON hospitaldb.* TO 'rol_bi';

-- Rol ETL: INSERT y UPDATE masivo, sin DELETE
CREATE ROLE IF NOT EXISTS 'rol_etl';
GRANT SELECT, INSERT, UPDATE ON hospitaldb.* TO 'rol_etl';


-- 4. ASIGNACIÓN DE ROLES A USUARIOS
GRANT 'rol_admin'       TO 'hospitaldb_app'@'localhost';
GRANT 'rol_bi'          TO 'hospitaldb_readonly'@'localhost';
GRANT 'rol_etl'         TO 'hospitaldb_etl'@'localhost';
GRANT 'rol_admin'       TO 'hospitaldb_dba'@'localhost';

-- Activar roles por defecto al conectar
SET DEFAULT ROLE ALL TO
  'hospitaldb_app'@'localhost',
  'hospitaldb_readonly'@'localhost',
  'hospitaldb_etl'@'localhost',
  'hospitaldb_dba'@'localhost';

FLUSH PRIVILEGES;

-- 5. VISTAS DE SEGURIDAD (VIEWS)
-- Exponen solo la información necesaria por rol

-- Vista para médicos: pacientes sin DPI descifrado
CREATE OR REPLACE VIEW vista_pacientes_medico AS
SELECT
  p.id,
  p.nombres,
  p.apellidos,
  p.fechaNacimiento,
  TIMESTAMPDIFF(YEAR, p.fechaNacimiento, CURDATE()) AS edad,
  p.tipoSangre,
  p.telefono,
  p.email
FROM paciente p
WHERE p.activo = TRUE;

-- Vista para enfermeros: ingresos activos con info mínima
CREATE OR REPLACE VIEW vista_ingresos_enfermero AS
SELECT
  i.id AS ingreso_id,
  CONCAT(p.nombres, ' ', p.apellidos) AS nombre_paciente,
  a.nombre AS area,
  i.cama,
  i.fechaIngreso,
  i.estado
FROM ingreso i
  JOIN paciente p ON i.pacienteId = p.id
  JOIN area_hospital a ON i.areaId = a.id
WHERE i.estado = 'ACTIVO';

-- Vista para recepcionista: citas con info básica
CREATE OR REPLACE VIEW vista_citas_recepcion AS
SELECT
  c.id,
  c.fechaHora,
  c.estado,
  c.motivo,
  CONCAT(p.nombres, ' ', p.apellidos) AS paciente,
  CONCAT(m.nombres, ' ', m.apellidos) AS medico,
  m.especialidad
FROM cita c
  JOIN paciente p ON c.pacienteId = p.id
  JOIN medico m ON c.medicoId = m.id;

-- Vista para BI: métricas de citas por mes (sin datos sensibles)
CREATE OR REPLACE VIEW vista_bi_citas_mensuales AS
SELECT
  YEAR(fechaHora)  AS anio,
  MONTH(fechaHora) AS mes,
  estado,
  COUNT(*)         AS total
FROM cita
GROUP BY YEAR(fechaHora), MONTH(fechaHora), estado;

-- Vista para BI: medicamentos más prescritos
CREATE OR REPLACE VIEW vista_bi_medicamentos_top AS
SELECT
  m.nombre,
  m.presentacion,
  COUNT(p.id) AS total_prescripciones,
  m.stockActual
FROM prescripcion p
  JOIN medicamento m ON p.medicamentoId = m.id
GROUP BY m.id, m.nombre, m.presentacion, m.stockActual
ORDER BY total_prescripciones DESC;

-- Vista para BI: ocupación por área
CREATE OR REPLACE VIEW vista_bi_ocupacion_areas AS
SELECT
  a.nombre AS area,
  a.capacidad,
  COUNT(i.id) AS ocupados,
  ROUND((COUNT(i.id) / a.capacidad) * 100, 2) AS porcentaje_ocupacion
FROM area_hospital a
  LEFT JOIN ingreso i ON a.id = i.areaId AND i.estado = 'ACTIVO'
GROUP BY a.id, a.nombre, a.capacidad;

-- 6. CIFRADO DE DATOS SENSIBLES
-- Campo sensible: DPI de pacientes, médicos y enfermeros
-- Función de cifrado: AES_ENCRYPT con clave de entorno

-- Procedimiento para insertar paciente con DPI cifrado
DELIMITER $$

CREATE PROCEDURE IF NOT EXISTS sp_insertar_paciente(
  IN p_dpi            VARCHAR(20),
  IN p_nombres        VARCHAR(100),
  IN p_apellidos      VARCHAR(100),
  IN p_fechaNac       DATE,
  IN p_tipoSangre     VARCHAR(10),
  IN p_telefono       VARCHAR(15),
  IN p_email          VARCHAR(100),
  IN p_direccion      TEXT,
  IN p_claveAES       VARCHAR(64)   -- la clave viene del backend, nunca hardcodeada
)
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;
    INSERT INTO paciente (
      dpiCifrado, nombres, apellidos, fechaNacimiento,
      tipoSangre, telefono, email, direccion, activo, creadoEn, actualizadoEn
    ) VALUES (
      TO_BASE64(AES_ENCRYPT(p_dpi, p_claveAES)),
      p_nombres, p_apellidos, p_fechaNac,
      p_tipoSangre, p_telefono, p_email, p_direccion,
      TRUE, NOW(), NOW()
    );
  COMMIT;
END$$

-- Función para descifrar DPI (solo roles con permiso de EXECUTE)
CREATE FUNCTION IF NOT EXISTS fn_descifrar_dpi(
  p_dpiCifrado  VARCHAR(255),
  p_claveAES    VARCHAR(64)
) RETURNS VARCHAR(20) DETERMINISTIC
BEGIN
  RETURN AES_DECRYPT(FROM_BASE64(p_dpiCifrado), p_claveAES);
END$$

DELIMITER ;

-- Solo admin puede ejecutar la función de descifrado
GRANT EXECUTE ON FUNCTION hospitaldb.fn_descifrar_dpi TO 'rol_admin';
GRANT EXECUTE ON PROCEDURE hospitaldb.sp_insertar_paciente TO 'rol_medico';
GRANT EXECUTE ON PROCEDURE hospitaldb.sp_insertar_paciente TO 'rol_admin';



