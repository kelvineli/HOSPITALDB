// Utilidades de Validación — HospitalDB
// detección de DPI duplicado via dpiHash (SHA-256)
import crypto from 'crypto';
import prisma from '../config/prisma.js';

// SHA-256 es unidireccional: no se puede recuperar el DPI desde el hash.
// Solo sirve para comparar si dos DPIs son iguales sin descifrar nada.
export const generarHashDPI = (dpi) => {
  const dpiLimpio = dpi.toString().replace(/[^\d]/g, '');
  return crypto.createHash('sha256').update(dpiLimpio).digest('hex');
};

// ── Validar formato de DPI (13 dígitos) ───────
export const validarFormatoDPI = (dpi) => {
  if (!dpi) return { valido: false, error: 'DPI es requerido.' };

  const dpiLimpio = dpi.toString().replace(/[^\d]/g, '');

  if (dpiLimpio.length !== 13)
    return { valido: false, error: 'El DPI debe tener exactamente 13 dígitos.' };

  return { valido: true };
};

// Correcta: usa dpiHash (SHA-256 determinístico) en lugar de AES (que usa IV aleatorio).
// AES-CBC produce resultados distintos cada vez con el mismo input y nunca iguales.
// SHA-256 del mismo DPI siempre produce el mismo hash y comparación fiable.
export const verificarDPIDuplicado = async (dpi, pacienteIdExcluir = null) => {
  try {
    const hash = generarHashDPI(dpi);

    const where = { dpiHash: hash };
    if (pacienteIdExcluir) {
      where.NOT = { id: pacienteIdExcluir };
    }

    const existe = await prisma.paciente.findFirst({ where });

    if (existe) {
      return { duplicado: true, error: 'Este DPI ya está registrado en el sistema.' };
    }

    return { duplicado: false };
  } catch (err) {
    throw new Error(`Error al verificar DPI: ${err.message}`);
  }
};

// Validar teléfono (8 dígitos Guatemala)
export const validarTelefono = (telefono, requerido = false) => {
  if (!telefono) {
    return requerido
      ? { valido: false, error: 'Teléfono es requerido.' }
      : { valido: true };
  }

  const limpio = telefono.toString().replace(/[^\d]/g, '');

  if (limpio.length !== 8)
    return { valido: false, error: 'El teléfono debe tener exactamente 8 dígitos.' };

  return { valido: true };
};

// Validar email
export const validarEmail = (email, requerido = false) => {
  if (!email) {
    return requerido
      ? { valido: false, error: 'Email es requerido.' }
      : { valido: true };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { valido: false, error: 'El correo electrónico tiene formato inválido.' };

  if (email.length > 100)
    return { valido: false, error: 'El correo no puede exceder 100 caracteres.' };

  return { valido: true };
};

// Validar nombres / apellidos 
export const validarNombreApellido = (valor, esApellido = false) => {
  const campo = esApellido ? 'Apellidos' : 'Nombres';

  if (!valor || typeof valor !== 'string' || !valor.trim())
    return { valido: false, error: `${campo} son requeridos.` };

  const limpio = valor.trim();

  if (limpio.length < 2)
    return { valido: false, error: `${campo} deben tener al menos 2 caracteres.` };

  if (limpio.length > 100)
    return { valido: false, error: `${campo} no pueden exceder 100 caracteres.` };

  if (!/^[a-záéíóúñüA-ZÁÉÍÓÚÑÜ\s\-']+$/.test(limpio))
    return { valido: false, error: `${campo} contienen caracteres inválidos.` };

  return { valido: true };
};

// Validar fecha de nacimiento
export const validarFechaNacimiento = (fecha) => {
  if (!fecha) return { valido: false, error: 'Fecha de nacimiento es requerida.' };

  const d = new Date(fecha);
  if (isNaN(d.getTime())) return { valido: false, error: 'Fecha de nacimiento inválida.' };

  const hoy = new Date();
  if (d > hoy) return { valido: false, error: 'La fecha de nacimiento no puede ser en el futuro.' };

  const hace150 = new Date();
  hace150.setFullYear(hace150.getFullYear() - 150);
  if (d < hace150) return { valido: false, error: 'Fecha de nacimiento parece inválida (más de 150 años).' };

  const hace1 = new Date();
  hace1.setFullYear(hace1.getFullYear() - 1);
  if (d > hace1) return { valido: false, error: 'El paciente debe tener al menos 1 año de edad.' };

  return { valido: true };
};

// Validar tipo de sangre
export const validarTipoSangre = (tipoSangre) => {
  const validos = ['A_POS','A_NEG','B_POS','B_NEG','AB_POS','AB_NEG','O_POS','O_NEG'];
  if (!validos.includes(tipoSangre?.toString().toUpperCase()))
    return { valido: false, error: `Tipo de sangre inválido. Valores permitidos: ${validos.join(', ')}` };
  return { valido: true };
};

// Validación completa para CREAR paciente
export const validarCrearPaciente = async (datos) => {
  const errores = [];

  // DPI: formato + duplicado
  const vDPI = validarFormatoDPI(datos.dpi);
  if (!vDPI.valido) {
    errores.push(vDPI.error);
  } else {
    try {
      const dup = await verificarDPIDuplicado(datos.dpi);
      if (dup.duplicado) errores.push(dup.error);
    } catch (e) {
      errores.push(e.message);
    }
  }

  // Nombres y apellidos
  const vNom = validarNombreApellido(datos.nombres, false);
  if (!vNom.valido) errores.push(vNom.error);

  const vApe = validarNombreApellido(datos.apellidos, true);
  if (!vApe.valido) errores.push(vApe.error);

  // Fecha de nacimiento
  const vFecha = validarFechaNacimiento(datos.fechaNacimiento);
  if (!vFecha.valido) errores.push(vFecha.error);

  // Teléfono (opcional pero si se envía debe ser válido)
  if (datos.telefono) {
    const vTel = validarTelefono(datos.telefono);
    if (!vTel.valido) errores.push(vTel.error);
  }

  // Email (opcional)
  if (datos.email) {
    const vEmail = validarEmail(datos.email);
    if (!vEmail.valido) errores.push(vEmail.error);
  }

  // Tipo de sangre (opcional)
  if (datos.tipoSangre) {
    const vSangre = validarTipoSangre(datos.tipoSangre);
    if (!vSangre.valido) errores.push(vSangre.error);
  }

  return { valido: errores.length === 0, errores };
};

// Validación para ACTUALIZAR paciente
export const validarActualizarPaciente = async (datos, pacienteId) => {
  const errores = [];

  if (datos.nombres) {
    const v = validarNombreApellido(datos.nombres, false);
    if (!v.valido) errores.push(v.error);
  }
  if (datos.apellidos) {
    const v = validarNombreApellido(datos.apellidos, true);
    if (!v.valido) errores.push(v.error);
  }
  if (datos.telefono) {
    const v = validarTelefono(datos.telefono);
    if (!v.valido) errores.push(v.error);
  }
  if (datos.email) {
    const v = validarEmail(datos.email);
    if (!v.valido) errores.push(v.error);
  }
  if (datos.tipoSangre) {
    const v = validarTipoSangre(datos.tipoSangre);
    if (!v.valido) errores.push(v.error);
  }

  return { valido: errores.length === 0, errores };
};

// ────────────────────────────────────────────
// VALIDACIONES PARA MÉDICOS
// ────────────────────────────────────────────

// Validar número colegiado
export const validarNumeroColegiado = (numeroColegiado) => {
  if (!numeroColegiado || typeof numeroColegiado !== 'string' || !numeroColegiado.trim())
    return { valido: false, error: 'Número colegiado es requerido.' };

  const limpio = numeroColegiado.trim();
  if (limpio.length < 3 || limpio.length > 20)
    return { valido: false, error: 'El número colegiado debe tener entre 3 y 20 caracteres.' };

  return { valido: true };
};

// Validar especialidad
export const validarEspecialidad = (especialidad) => {
  if (!especialidad || typeof especialidad !== 'string' || !especialidad.trim())
    return { valido: false, error: 'Especialidad es requerida.' };

  const limpio = especialidad.trim();
  if (limpio.length < 3 || limpio.length > 100)
    return { valido: false, error: 'La especialidad debe tener entre 3 y 100 caracteres.' };

  return { valido: true };
};

// Validar usuario (username)
export const validarUsername = (username) => {
  if (!username || typeof username !== 'string' || !username.trim())
    return { valido: false, error: 'Usuario es requerido.' };

  const limpio = username.trim();
  if (limpio.length < 3 || limpio.length > 50)
    return { valido: false, error: 'El usuario debe tener entre 3 y 50 caracteres.' };

  if (!/^[a-z0-9_\-\.]+$/.test(limpio.toLowerCase()))
    return { valido: false, error: 'El usuario contiene caracteres inválidos. Solo letras, números, puntos, guiones y guiones bajos.' };

  return { valido: true };
};

// Validar contraseña
export const validarPassword = (password) => {
  if (!password || typeof password !== 'string')
    return { valido: false, error: 'Contraseña es requerida.' };

  if (password.length < 8)
    return { valido: false, error: 'La contraseña debe tener al menos 8 caracteres.' };

  if (!/[A-Z]/.test(password))
    return { valido: false, error: 'La contraseña debe contener al menos una mayúscula.' };

  if (!/[a-z]/.test(password))
    return { valido: false, error: 'La contraseña debe contener al menos una minúscula.' };

  if (!/[0-9]/.test(password))
    return { valido: false, error: 'La contraseña debe contener al menos un número.' };

  return { valido: true };
};

// Validar turno de enfermero
export const validarTurno = (turno) => {
  const turnos = ['MAÑANA', 'TARDE', 'NOCHE'];
  if (!turno || !turnos.includes(turno.toString().toUpperCase()))
    return { valido: false, error: 'Turno inválido. Valores permitidos: MAÑANA, TARDE, NOCHE' };
  return { valido: true };
};

// Validación completa para CREAR médico
export const validarCrearMedico = async (datos) => {
  const errores = [];

  // DPI
  const vDPI = validarFormatoDPI(datos.dpi);
  if (!vDPI.valido) {
    errores.push(vDPI.error);
  } else {
    try {
      const dup = await verificarDPIDuplicado(datos.dpi);
      if (dup.duplicado) errores.push(dup.error);
    } catch (e) {
      errores.push(e.message);
    }
  }

  // Nombres y apellidos
  const vNom = validarNombreApellido(datos.nombres, false);
  if (!vNom.valido) errores.push(vNom.error);

  const vApe = validarNombreApellido(datos.apellidos, true);
  if (!vApe.valido) errores.push(vApe.error);

  // Especialidad
  const vEsp = validarEspecialidad(datos.especialidad);
  if (!vEsp.valido) errores.push(vEsp.error);

  // Número colegiado
  const vNum = validarNumeroColegiado(datos.numeroColegiado);
  if (!vNum.valido) errores.push(vNum.error);

  // Email
  const vEmail = validarEmail(datos.email, true);
  if (!vEmail.valido) errores.push(vEmail.error);

  // Teléfono (opcional)
  if (datos.telefono) {
    const vTel = validarTelefono(datos.telefono);
    if (!vTel.valido) errores.push(vTel.error);
  }

  // Username
  const vUser = validarUsername(datos.username);
  if (!vUser.valido) errores.push(vUser.error);

  // Password
  const vPass = validarPassword(datos.password);
  if (!vPass.valido) errores.push(vPass.error);

  // Verificar usuario único
  try {
    const existe = await prisma.usuarioSistema.findUnique({
      where: { username: datos.username?.trim().toLowerCase() }
    });
    if (existe) errores.push('El usuario ya existe en el sistema.');
  } catch (e) {
    // ignorar
  }

  return { valido: errores.length === 0, errores };
};

// Validación para ACTUALIZAR médico
export const validarActualizarMedico = async (datos, medicoId) => {
  const errores = [];

  if (datos.nombres) {
    const v = validarNombreApellido(datos.nombres, false);
    if (!v.valido) errores.push(v.error);
  }
  if (datos.apellidos) {
    const v = validarNombreApellido(datos.apellidos, true);
    if (!v.valido) errores.push(v.error);
  }
  if (datos.especialidad) {
    const v = validarEspecialidad(datos.especialidad);
    if (!v.valido) errores.push(v.error);
  }
  if (datos.email) {
    const v = validarEmail(datos.email, true);
    if (!v.valido) errores.push(v.error);
  }
  if (datos.telefono) {
    const v = validarTelefono(datos.telefono);
    if (!v.valido) errores.push(v.error);
  }

  return { valido: errores.length === 0, errores };
};

// ────────────────────────────────────────────
// VALIDACIONES PARA ENFERMEROS
// ────────────────────────────────────────────

// Validación completa para CREAR enfermero
export const validarCrearEnfermero = async (datos) => {
  const errores = [];

  // DPI
  const vDPI = validarFormatoDPI(datos.dpi);
  if (!vDPI.valido) {
    errores.push(vDPI.error);
  } else {
    try {
      const dup = await verificarDPIDuplicado(datos.dpi);
      if (dup.duplicado) errores.push(dup.error);
    } catch (e) {
      errores.push(e.message);
    }
  }

  // Nombres y apellidos
  const vNom = validarNombreApellido(datos.nombres, false);
  if (!vNom.valido) errores.push(vNom.error);

  const vApe = validarNombreApellido(datos.apellidos, true);
  if (!vApe.valido) errores.push(vApe.error);

  // Área
  if (!datos.areaId) {
    errores.push('Área es requerida.');
  } else {
    try {
      const areaExiste = await prisma.areaHospital.findUnique({
        where: { id: parseInt(datos.areaId) }
      });
      if (!areaExiste) errores.push('Área seleccionada no existe.');
    } catch (e) {
      errores.push('Error al verificar área.');
    }
  }

  // Turno
  const vTurno = validarTurno(datos.turno);
  if (!vTurno.valido) errores.push(vTurno.error);

  // Username
  const vUser = validarUsername(datos.username);
  if (!vUser.valido) errores.push(vUser.error);

  // Password
  const vPass = validarPassword(datos.password);
  if (!vPass.valido) errores.push(vPass.error);

  // Verificar usuario único
  try {
    const existe = await prisma.usuarioSistema.findUnique({
      where: { username: datos.username?.trim().toLowerCase() }
    });
    if (existe) errores.push('El usuario ya existe en el sistema.');
  } catch (e) {
    // ignorar
  }

  return { valido: errores.length === 0, errores };
};

// Validación para ACTUALIZAR enfermero
export const validarActualizarEnfermero = async (datos, enfermeroId) => {
  const errores = [];

  if (datos.nombres) {
    const v = validarNombreApellido(datos.nombres, false);
    if (!v.valido) errores.push(v.error);
  }
  if (datos.apellidos) {
    const v = validarNombreApellido(datos.apellidos, true);
    if (!v.valido) errores.push(v.error);
  }
  if (datos.areaId) {
    try {
      const areaExiste = await prisma.areaHospital.findUnique({
        where: { id: parseInt(datos.areaId) }
      });
      if (!areaExiste) errores.push('Área seleccionada no existe.');
    } catch (e) {
      errores.push('Error al verificar área.');
    }
  }
  if (datos.turno) {
    const v = validarTurno(datos.turno);
    if (!v.valido) errores.push(v.error);
  }

  return { valido: errores.length === 0, errores };
};
