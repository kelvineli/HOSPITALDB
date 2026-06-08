// HospitalDB - Proceso ETL
// Módulo 3: Extract, Transform, Load
// Fuentes: CSV (pacientes) + JSON simulando Excel (medicamentos)
import { PrismaClient } from '@prisma/client';
import { createReadStream, existsSync } from 'fs';
import { createInterface } from 'readline';
import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';

dotenv.config({ path: path.resolve('../../.env') });

const prisma = new PrismaClient();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── Funciones de cifrado (iguales a las de la app) ─
const AES_KEY = (process.env.AES_KEY || '').padEnd(32, '0').slice(0, 32);

// AES-256-CBC — confidencialidad del DPI
const cifrarDPI = (dpi) => {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(AES_KEY), iv);
  let cifrado = cipher.update(dpi, 'utf8', 'base64');
  cifrado += cipher.final('base64');
  return `${iv.toString('base64')}:${cifrado}`;
};

// SHA-256 — hash determinístico para detección de duplicados
// El mismo DPI siempre produce el mismo hash (a diferencia de AES con IV aleatorio)
const hashDPI = (dpi) => {
  const limpio = dpi.replace(/[^\d]/g, '');
  return crypto.createHash('sha256').update(limpio).digest('hex');
};

// EXTRACT: Leer CSV de pacientes
async function extractPacientesCSV(filePath) {
  console.log(`[EXTRACT] Leyendo archivo: ${filePath}`);
  const pacientes = [];

  if (!existsSync(filePath)) {
    console.warn(`Archivo no encontrado: ${filePath}. Usando datos de ejemplo.`);
    // Datos de ejemplo si no existe el CSV
    return [
      { dpi: '1234 56789 0101', nombres: 'Rosa', apellidos: 'Monterroso López', fechaNac: '1985-03-15', sangre: 'O_POS', tel: '55551234', email: 'rosa.m@email.com' },
      { dpi: '2345 67890 1212', nombres: 'Héctor', apellidos: 'Fuentes García', fechaNac: '1970-11-20', sangre: 'A_NEG', tel: '55552345', email: 'hector.f@email.com' },
    ];
  }

  return new Promise((resolve, reject) => {
    const rl = createInterface({ input: createReadStream(filePath) });
    let isHeader = true;

    rl.on('line', (line) => {
      if (isHeader) { isHeader = false; return; } // Saltar encabezado
      const [dpi, nombres, apellidos, fechaNac, sangre, tel, email] = line.split(',').map(s => s.trim());
      if (dpi) pacientes.push({ dpi, nombres, apellidos, fechaNac, sangre, tel, email });
    });

    rl.on('close', () => { console.log(`   ✓ ${pacientes.length} registros extraídos`); resolve(pacientes); });
    rl.on('error', reject);
  });
}

// EXTRACT: Leer JSON (simula Excel procesado)
async function extractMedicamentosJSON(filePath) {
  console.log(`[EXTRACT] Leyendo medicamentos desde: ${filePath}`);

  if (!existsSync(filePath)) {
    console.warn(`Archivo no encontrado. Usando datos de ejemplo.`);
    return [
      {
        nombre: 'Enalapril 10mg',
        generico: 'Enalapril maleato',
        presentacion: 'Tabletas',
        concentracion: '10mg',
        stock: 150,
        stockMin: 20,
        precio: 18.50
      }
    ];
  }

  const contenido = await fs.readFile(filePath, 'utf8');
  const data = JSON.parse(contenido);

  console.log(`   ✓ ${data.length} medicamentos extraídos`);
  return data;
}

// TRANSFORM: Pacientes
function transformPacientes(rawData) {
  console.log('\n[TRANSFORM] Transformando pacientes...');
  const transformados = [];
  const errores = [];

  for (const row of rawData) {
    try {
      // Validaciones
      if (!row.dpi || row.dpi.replace(/\s/g,'').length < 13) {
        throw new Error(`DPI inválido: ${row.dpi}`);
      }
      if (!row.nombres || !row.apellidos) {
        throw new Error('Nombres o apellidos vacíos');
      }
      const fecha = new Date(row.fechaNac);
      if (isNaN(fecha)) throw new Error(`Fecha inválida: ${row.fechaNac}`);

      // Transformaciones
      const dpiLimpio = row.dpi.trim();
      transformados.push({
        dpiCifrado:      cifrarDPI(dpiLimpio),               // AES-256: confidencialidad
        dpiHash:         hashDPI(dpiLimpio),                 // SHA-256: detección de duplicados
        nombres:         row.nombres.trim().toUpperCase(),   // Normalizar a mayúsculas
        apellidos:       row.apellidos.trim().toUpperCase(),
        fechaNacimiento: fecha,
        tipoSangre:      row.sangre || null,
        telefono:        row.tel?.replace(/\D/g, '') || null, // Solo dígitos
        email:           row.email?.toLowerCase().trim() || null,
      });
    } catch (e) {
      errores.push({ row, error: e.message });
    }
  }

  console.log(`   ✓ ${transformados.length} registros válidos`);
  if (errores.length > 0) console.warn(`${errores.length} registros con errores:`, errores);
  return transformados;
}

// ── TRANSFORM: Medicamentos ───────────────────
function transformMedicamentos(rawData) {
  console.log('[TRANSFORM] Transformando medicamentos...');
  return rawData
    .filter(m => m.nombre && m.precio > 0)
    .map(m => ({
      nombre:         m.nombre.trim(),
      nombreGenerico: m.generico?.trim() || m.nombre,
      presentacion:   m.presentacion?.trim() || 'Tabletas',
      concentracion:  m.concentracion?.trim() || 'N/A',
      stockActual:    parseInt(m.stock) || 0,
      stockMinimo:    parseInt(m.stockMin) || 10,
      precioUnitario: parseFloat(m.precio),
    }));
}

// ── LOAD: Carga a la BD ───────────────────────
async function loadPacientes(pacientes) {
  console.log('\n[LOAD] Cargando pacientes a la BD...');
  let insertados = 0, omitidos = 0;

  for (const paciente of pacientes) {
    try {
      await prisma.paciente.create({ data: paciente });
      insertados++;
    } catch (e) {
      if (e.code === 'P2002') omitidos++; // Duplicado
      else console.error(`Error al insertar paciente: ${e.message}`);
    }
  }

  console.log(`   ✓ ${insertados} pacientes insertados, ${omitidos} omitidos (duplicados)`);
}

async function loadMedicamentos(medicamentos) {
  console.log('[LOAD] Cargando medicamentos a la BD...');
  let insertados = 0;

  for (const med of medicamentos) {
    const existente = await prisma.medicamento.findFirst({
      where: { nombre: med.nombre }
    });

    if (existente) {
      await prisma.medicamento.update({
        where: { id: existente.id },
        data: {
          stockActual: {
            increment: med.stockActual
          },
          precioUnitario: med.precioUnitario
        }
      });
    } else {
      await prisma.medicamento.create({
        data: med
      });
    }
  }

  console.log(`   ✓ ${insertados} medicamentos procesados`);
}

// ── PROCESO ETL COMPLETO ──────────────────────
async function runETL() {
  console.log('  HospitalDB - Proceso ETL');
  console.log('  Módulo 3: Carga Masiva');

  const inicio = Date.now();

  // Rutas de archivos fuente (ajustar según donde estén los CSVs)
  const csvPacientes   = path.resolve(__dirname, 'data/pacientes.csv');
  const jsonMedicamentos = path.resolve(__dirname, 'data/medicamentos.json');

  // 1. EXTRACT
  const rawPacientes    = await extractPacientesCSV(csvPacientes);
  const rawMedicamentos = await extractMedicamentosJSON(jsonMedicamentos);

  // 2. TRANSFORM
  const pacientesLimpios    = transformPacientes(rawPacientes);
  const medicamentosLimpios = transformMedicamentos(rawMedicamentos);

  // 3. LOAD
  await loadPacientes(pacientesLimpios);
  await loadMedicamentos(medicamentosLimpios);

  const duracion = ((Date.now() - inicio) / 1000).toFixed(2);
  console.log(`\nETL completado en ${duracion}s`);
}

runETL()
  .catch(e => { console.error('Error en ETL:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());