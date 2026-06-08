# HospitalDB - Sistema Integrado de Gestión Hospitalaria
**Proyecto Final - Base de Datos II | UPANA | KELVIN ELÍ RAMÍREZ PONCIANO 000131643**

## Requisitos previos
- Node.js 18+
- MySQL 8.x (corriendo en localhost:3306)
- npm o yarn

## Instalación y configuración

### 1. Clonar / abrir el proyecto
```bash
cd hospitaldb
```

### 2. Configurar variables de entorno del backend
```bash
cd backend
cp .env.example .env
# Editar .env con las credenciales de MySQL
```

El `.env` debe quedar así (esto según el script SQL):
```env
DATABASE_URL="mysql://hospitaldb_app:H0sp!t4l_App#2026@localhost:3306/hospitaldb"
JWT_SECRET="hospitaldb_jwt_super_secreto_2026_upana"
JWT_EXPIRES_IN="8h"
AES_KEY="HospitalDB_AES_Key_32Chars_2026!!"
PORT=3001
NODE_ENV=development
```

### 3. Ejecutar scripts SQL
En MySQL Workbench o terminal:
```sql
-- Primero crear la BD base
CREATE DATABASE IF NOT EXISTS hospitaldb;

-- Luego ejecutar el script paso a paso 
/*
Por ejemplo, el script está ordenado por fases, como estas:

1. CREACIÓN DE LA BASE DE DATOS, TABLAS Y OTROS
2. CREACIÓN DE USUARIOS DE BASE DE DATOS
3. MODELO RBAC - ROLES Y PRIVILEGIOS

Y así, entonces lo ideal para evitar errores es ir ejecutando de paso en paso, primero todo lo de la parte 1, luego todo lo de la parte 2 y así sucesivamente.
*/
source script/sql/sqlScript.sql
source script/sql/sqlHistorico.sql
```

### 4. Instalar dependencias del backend
```bash
cd backend
npm install
```

### 5. Ejecutar migraciones de Prisma
```bash
npm run db:generate
```

### 6. Poblar la base de datos (seed)
```bash
node scripts/seed/seed.js
```
Esto crea **1,200+ registros** distribuidos entre todas las tablas.

### 7. Ejecutar el backend
```bash
npm run dev
# Servidor en http://localhost:3001
```

### 8. Instalar y ejecutar el frontend
```bash
cd ../frontend
npm install
npm run dev
# App en http://localhost:5173
```

---

## Credenciales de prueba

| Usuario       | Contraseña      | Rol            |
|---------------|-----------------|----------------|
| admin         | Admin123!       | ADMIN          |
| medico1       | Medico123!      | MEDICO         |
| enfermero1    | Enfermero123!   | ENFERMERO      |
| recepcion1    | Recepcion123!   | RECEPCIONISTA  |

---

## API Endpoints principales

| Método | Endpoint                    | Roles permitidos          |
|--------|-----------------------------|---------------------------|
| POST   | /api/auth/login             | Todos                     |
| GET    | /api/pacientes              | Todos (autenticados)      |
| POST   | /api/pacientes              | ADMIN, MEDICO, RECEPCION  |
| GET    | /api/citas                  | Todos (autenticados)      |
| POST   | /api/citas                  | ADMIN, MEDICO, RECEPCION  |
| POST   | /api/prescripciones         | ADMIN, MEDICO             |
| POST   | /api/ingresos               | ADMIN, MEDICO, RECEPCION  |
| PATCH  | /api/ingresos/:id/alta      | ADMIN, MEDICO             |
| GET    | /api/admin/auditoria        | ADMIN                     |
| GET    | /api/reportes/resumen       | ADMIN                     |

---

## Proceso ETL
```bash
cd scripts/etl
node etl.js
```
Se colocan todos los archivos fuente en `scripts/etl/data/`:
- `pacientes.csv` — columnas: dpi, nombres, apellidos, fechaNac, sangre, tel, email
- `medicamentos.json` — array de objetos con nombre, generico, presentacion, etc.

---

## Conexión Power BI

Usar el usuario **readonly** para conectar Power BI:
- **Servidor:** localhost
- **Puerto:** 3306
- **BD:** hospitaldb
- **Usuario:** hospitaldb_readonly
- **Contraseña:** R3adOnly_BI#2026

Las **vistas** disponibles para dashboards:
- `vista_bi_citas_mensuales` — citas por mes y estado
- `vista_bi_medicamentos_top` — medicamentos más prescritos
- `vista_bi_ocupacion_areas` — % ocupación por área

---

## Estructura del proyecto

```
hospitaldb/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma        # Modelo de datos (10 tablas)
│   ├── src/
│   │   ├── index.js             # Servidor Express principal
│   │   ├── config/
│   │   │   └── prisma.js        # Cliente Prisma singleton
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── paciente.controller.js
│   │   │   └── transacciones.controller.js  # Módulo 5 ACID
│   │   ├── middleware/
│   │   │   └── auth.middleware.js  # JWT + RBAC + Auditoría
│   │   ├── routes/
│   │   │   └── *.routes.js
│   │   └── utils/
│   │       ├── crypto.js        # Cifrado AES-256 para DPI
│   │       └── logger.js        # Winston logger
│   └── .env.example
├── frontend/                    # React (Vite)
├── scripts/
│   ├── sql/
│   │   ├── sqlScript.sql      # Base de datos principal
│   │   └── sqlHistorico.sql   # Tablas históricas
│   ├── seed/
│   │   └── seed.js              # 1200+ registros
│   └── etl/
│       └── etl.js               # Proceso ETL (CSV + JSON)
└── README.md
```

---

## Módulos implementados

| Módulo | Descripción |
| 1 - Conexión | Prisma ORM + string de conexión en .env 
| 2 - Seguridad | Usuarios, roles RBAC, vistas, AES, bcrypt, SQL Injection prevention 
| 3 - Carga masiva | Seed 1200+ registros, ETL CSV+JSON, SELECT INTO 
| 4 - Dashboards | Vistas BI + endpoints de reportes (conectar a Power BI) 
| 5 - Transacciones | 4 transacciones ACID con Prisma $transaction 
