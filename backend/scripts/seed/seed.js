// Seed de la Base de Datos
// Genera 1000+ registros distribuidos
// Módulo 3: Carga masiva
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config({ path: '../../.env' });

const prisma = new PrismaClient();

// Helpers 
const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randDate = (start, end) => new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));

const AES_KEY = (process.env.AES_KEY || '').padEnd(32, '0').slice(0, 32);
const cifrarDPI = (dpi) => {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(AES_KEY), iv);
  let cifrado = cipher.update(dpi, 'utf8', 'base64');
  cifrado += cipher.final('base64');
  return `${iv.toString('base64')}:${cifrado}`;
};

// Hash SHA-256 determinístico — para detección de duplicados
const hashDPI = (dpi) => {
  const limpio = dpi.replace(/[^\d]/g, '');
  return crypto.createHash('sha256').update(limpio).digest('hex');
};

// Datos de ejemplo 
const nombres = ['Carlos', 'María', 'José', 'Ana', 'Luis', 'Sofia', 'Pedro', 'Laura', 'Diego', 'Valeria', 'Fernando', 'Isabella', 'Roberto', 'Camila', 'Eduardo', 'Natalia', 'Miguel', 'Gabriela', 'Andrés', 'Daniela', 'Jorge', 'Alejandra', 'Marco', 'Paola', 'Sergio'];
const apellidos = ['García', 'López', 'Martínez', 'González', 'Rodríguez', 'Pérez', 'Sánchez', 'Ramírez', 'Torres', 'Flores', 'Rivera', 'Morales', 'Castro', 'Reyes', 'Cruz', 'Mendoza', 'Vargas', 'Romero', 'Jiménez', 'Ortiz', 'Gutiérrez', 'Chávez', 'Ramos', 'Herrera', 'Medina'];
const especialidades = ['Medicina General', 'Pediatría', 'Cardiología', 'Neurología', 'Ortopedia', 'Ginecología', 'Dermatología', 'Psiquiatría', 'Oncología', 'Emergenciología'];
const tiposSangre = ['A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG'];
const motivosCita = ['Consulta general', 'Control mensual', 'Dolor de cabeza', 'Fiebre persistente', 'Control de presión', 'Revisión de resultados', 'Dolor abdominal', 'Chequeo anual', 'Seguimiento tratamiento', 'Renovación de receta'];
const diagnosticosCIE = [
  { desc: 'Hipertensión arterial esencial', cod: 'I10' },
  { desc: 'Diabetes mellitus tipo 2', cod: 'E11' },
  { desc: 'Infección de vías urinarias', cod: 'N39.0' },
  { desc: 'Neumonía bacteriana', cod: 'J15' },
  { desc: 'Gastroenteritis aguda', cod: 'A09' },
  { desc: 'Migraña sin aura', cod: 'G43.0' },
  { desc: 'Lumbalgia crónica', cod: 'M54.5' },
  { desc: 'Ansiedad generalizada', cod: 'F41.1' },
  { desc: 'Artritis reumatoide', cod: 'M06.9' },
  { desc: 'Faringitis aguda', cod: 'J02.9' },
];
const medicamentosData = [
  { nombre: 'Losartán 50mg', nombreGenerico: 'Losartán potásico', presentacion: 'Tabletas', concentracion: '50mg', precio: 45.00 },
  { nombre: 'Metformina 850mg', nombreGenerico: 'Metformina HCl', presentacion: 'Tabletas', concentracion: '850mg', precio: 28.50 },
  { nombre: 'Amoxicilina 500mg', nombreGenerico: 'Amoxicilina', presentacion: 'Cápsulas', concentracion: '500mg', precio: 15.75 },
  { nombre: 'Ibuprofeno 400mg', nombreGenerico: 'Ibuprofeno', presentacion: 'Tabletas', concentracion: '400mg', precio: 12.00 },
  { nombre: 'Omeprazol 20mg', nombreGenerico: 'Omeprazol', presentacion: 'Cápsulas', concentracion: '20mg', precio: 22.50 },
  { nombre: 'Atorvastatina 20mg', nombreGenerico: 'Atorvastatina cálcica', presentacion: 'Tabletas', concentracion: '20mg', precio: 38.00 },
  { nombre: 'Paracetamol 500mg', nombreGenerico: 'Acetaminofén', presentacion: 'Tabletas', concentracion: '500mg', precio: 8.00 },
  { nombre: 'Ciprofloxacino 500mg', nombreGenerico: 'Ciprofloxacino', presentacion: 'Tabletas', concentracion: '500mg', precio: 32.00 },
  { nombre: 'Salbutamol Inhalador', nombreGenerico: 'Salbutamol', presentacion: 'Inhalador', concentracion: '100mcg/dosis', precio: 65.00 },
  { nombre: 'Sertralina 50mg', nombreGenerico: 'Sertralina HCl', presentacion: 'Tabletas', concentracion: '50mg', precio: 55.00 },
];
const areasHospital = [
  { nombre: 'Urgencias', descripcion: 'Atención de emergencias', capacidad: 30, piso: 1 },
  { nombre: 'Medicina Interna', descripcion: 'Hospitalización adultos', capacidad: 40, piso: 2 },
  { nombre: 'Pediatría', descripcion: 'Atención pediátrica', capacidad: 25, piso: 3 },
  { nombre: 'Cirugía General', descripcion: 'Post-operatorio y cirugía', capacidad: 20, piso: 2 },
  { nombre: 'UCI', descripcion: 'Unidad de cuidados intensivos', capacidad: 10, piso: 1 },
  { nombre: 'Ginecología', descripcion: 'Salud femenina y maternidad', capacidad: 20, piso: 4 },
  { nombre: 'Cardiología', descripcion: 'Enfermedades cardíacas', capacidad: 15, piso: 3 },
  { nombre: 'Neurología', descripcion: 'Enfermedades neurológicas', capacidad: 15, piso: 4 },
];

// SEED PRINCIPAL 
async function main() {
  console.log('Iniciando seed de HospitalDB...\n');

  // 1. Áreas del hospital
  console.log('Creando áreas hospitalarias...');
  const areas = await Promise.all(
    areasHospital.map(a => prisma.areaHospital.create({ data: a }))
  );

  // 2. Medicamentos
  console.log('Creando medicamentos...');
  const medicamentos = await Promise.all(
    medicamentosData.map(m => prisma.medicamento.create({
      data: {
        nombre:         m.nombre,
        nombreGenerico: m.nombreGenerico,
        presentacion:   m.presentacion,
        concentracion:  m.concentracion,
        precioUnitario: m.precio,
        stockActual:    randInt(50, 300),
        stockMinimo:    20,
      }
    }))
  );

  // 3. Usuarios del sistema
  console.log('Creando usuarios del sistema...');
  const passwordAdmin = await bcrypt.hash('Admin123!', 12);
  const passwordMed   = await bcrypt.hash('Medico123!', 12);
  const passwordEnf   = await bcrypt.hash('Enfermero123!', 12);
  const passwordRecep = await bcrypt.hash('Recepcion123!', 12);

  const adminUser = await prisma.usuarioSistema.create({
    data: { username: 'admin', passwordHash: passwordAdmin, rol: 'ADMIN' }
  });

  // 4. Médicos (10 médicos)
  console.log('Creando médicos...');
  const medicoUsers = [];
  for (let i = 0; i < 10; i++) {
    const n = rand(nombres); const a = rand(apellidos);
    const user = await prisma.usuarioSistema.create({
      data: { username: `medico${i+1}`, passwordHash: passwordMed, rol: 'MEDICO' }
    });
    const medico = await prisma.medico.create({
      data: {
        usuarioId: user.id,
        dpiCifrado: cifrarDPI(`${randInt(1000,9999)} ${randInt(10000,99999)} ${randInt(1000,9999)}`),
        nombres: n, apellidos: a,
        especialidad: especialidades[i % especialidades.length],
        numeroColegiado: `COL-${randInt(10000, 99999)}`,
        email: `${n.toLowerCase()}.${a.toLowerCase()}${i}@hospital.gt`,
        telefono: `5${randInt(1000000, 9999999)}`,
      }
    });
    medicoUsers.push(medico);
  }

  // 5. Enfermeros (8 enfermeros)
  console.log('Creando enfermeros...');
  const turnos = ['MAÑANA', 'TARDE', 'NOCHE'];
  for (let i = 0; i < 8; i++) {
    const n = rand(nombres); const a = rand(apellidos);
    const user = await prisma.usuarioSistema.create({
      data: { username: `enfermero${i+1}`, passwordHash: passwordEnf, rol: 'ENFERMERO' }
    });
    await prisma.enfermero.create({
      data: {
        usuarioId: user.id,
        dpiCifrado: cifrarDPI(`${randInt(1000,9999)} ${randInt(10000,99999)} ${randInt(1000,9999)}`),
        nombres: n, apellidos: a,
        areaId: areas[i % areas.length].id,
        turno: turnos[i % 3],
      }
    });
  }

  // 6. Usuario recepcionista
  await prisma.usuarioSistema.create({
    data: { username: 'recepcion1', passwordHash: passwordRecep, rol: 'RECEPCIONISTA' }
  });

  // 7. Pacientes (300 pacientes)
  console.log('Creando 300 pacientes...');
  const pacientes = [];
  for (let i = 0; i < 300; i++) {
    // Generar DPI único para este paciente (13 dígitos)
      const dpiRaw = `${String(randInt(1000,9999)).padStart(4,"0")}${String(randInt(10000,99999)).padStart(5,"0")}${String(i+1).padStart(4,"0")}`;
      const p = await prisma.paciente.create({
      data: {
        dpiCifrado: cifrarDPI(dpiRaw),
        dpiHash: hashDPI(dpiRaw),
        nombres:    rand(nombres),
        apellidos:  `${rand(apellidos)} ${rand(apellidos)}`,
        fechaNacimiento: randDate(new Date(1950,0,1), new Date(2005,11,31)),
        tipoSangre: rand(tiposSangre),
        telefono:   `5${randInt(1000000, 9999999)}`,
        email:      `paciente${i+1}@email.com`,
        direccion:  `${randInt(1,30)} Calle ${randInt(1,20)}-${randInt(1,99)}, Zona ${randInt(1,25)}, Guatemala`,
      }
    });
    pacientes.push(p);
  }

  // 8. Citas (500 citas distribuidas)
  console.log('Creando 500 citas...');
  const estadosCita = ['PROGRAMADA', 'COMPLETADA', 'CANCELADA', 'NO_ASISTIO'];
  const citas = [];
  for (let i = 0; i < 500; i++) {
    const estado = i < 200 ? 'PROGRAMADA' : rand(estadosCita);
    const fechaBase = estado === 'PROGRAMADA'
      ? randDate(new Date(), new Date(2025, 11, 31))
      : randDate(new Date(2024, 0, 1), new Date());
    const cita = await prisma.cita.create({
      data: {
        pacienteId: rand(pacientes).id,
        medicoId:   rand(medicoUsers).id,
        fechaHora:  fechaBase,
        motivo:     rand(motivosCita),
        estado,
      }
    });
    citas.push(cita);
  }

  // 9. Diagnósticos (para citas completadas)
  console.log('Creando diagnósticos...');
  const citasCompletadas = citas.filter(c => c.estado === 'COMPLETADA');
  const diagnosticos = [];
  for (const cita of citasCompletadas) {
    const dx = rand(diagnosticosCIE);
    const diagnostico = await prisma.diagnostico.create({
      data: {
        pacienteId:  cita.pacienteId,
        citaId:      cita.id,
        descripcion: dx.desc,
        codigoCIE10: dx.cod,
        fechaDx:     cita.fechaHora,
      }
    });
    diagnosticos.push({ ...diagnostico, medicoId: cita.medicoId });
  }

  // 10. Prescripciones (una por diagnóstico)
  console.log('Creando prescripciones...');
  const dosis = ['1 tableta', '2 tabletas', '1 cápsula', '5ml', '10ml'];
  const frecuencias = ['Cada 8 horas', 'Cada 12 horas', 'Una vez al día', 'Cada 6 horas'];
  for (const dx of diagnosticos) {
    await prisma.prescripcion.create({
      data: {
        diagnosticoId: dx.id,
        medicoId:      dx.medicoId,
        medicamentoId: rand(medicamentos).id,
        dosis:         rand(dosis),
        frecuencia:    rand(frecuencias),
        duracionDias:  rand([3, 5, 7, 10, 14, 30]),
      }
    });
  }

  // 11. Ingresos hospitalarios (150 ingresos)
  console.log('Creando 150 ingresos hospitalarios...');
  const estadosIngreso = ['ALTA', 'ALTA', 'ALTA', 'TRASLADO', 'ACTIVO', 'ACTIVO'];
  for (let i = 0; i < 150; i++) {
    const estado = rand(estadosIngreso);
    const fechaIng = randDate(new Date(2024, 0, 1), new Date());
    await prisma.ingreso.create({
      data: {
        pacienteId:   rand(pacientes).id,
        areaId:       rand(areas).id,
        fechaIngreso: fechaIng,
        fechaEgreso:  estado !== 'ACTIVO' ? randDate(fechaIng, new Date()) : null,
        motivoIngreso: rand(['Cirugía programada', 'Emergencia', 'Control', 'Observación', 'Complicación post-operatoria']),
        estado,
        cama:         `${rand(['A','B','C','D'])}${randInt(1,10)}`,
      }
    });
  }

  console.log('\nSeed completado:');
  console.log('   - 8 áreas hospitalarias');
  console.log('   - 10 medicamentos');
  console.log('   - 1 admin + 10 médicos + 8 enfermeros + 1 recepcionista');
  console.log('   - 300 pacientes');
  console.log('   - 500 citas');
  console.log(`   - ${diagnosticos.length} diagnósticos`);
  console.log(`   - ${diagnosticos.length} prescripciones`);
  console.log('   - 150 ingresos hospitalarios');
  console.log(`\n   TOTAL: ~${300 + 500 + diagnosticos.length * 2 + 150 + 8 + 21}+ registros\n`);
  console.log('Credenciales de prueba:');
  console.log('   admin      / Admin123!');
  console.log('   medico1    / Medico123!');
  console.log('   enfermero1 / Enfermero123!');
  console.log('   recepcion1 / Recepcion123!');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
