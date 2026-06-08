import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import { Modal, Spinner, EmptyState, Alert } from '../../components/ui/index.jsx'
import CampoFormulario from '../../components/ui/CampoFormulario.jsx'
import { useFormValidacion, reglas } from '../../hooks/useFormValidacion.js'
import api from '../../utils/api.js'

// ── Reglas específicas para médicos ──────────
const reglasCrear = {
  dpi:             reglas.dpi,
  nombres:         reglas.nombres,
  apellidos:       reglas.apellidos,
  especialidad:    v => (!v?.trim() ? 'La especialidad es requerida.' : v.trim().length < 3 ? 'Mínimo 3 caracteres.' : null),
  numeroColegiado: v => (!v?.trim() ? 'El número colegiado es requerido.' : null),
  email:           v => reglas.email(v) ?? (!v?.trim() ? 'El correo es requerido.' : null),
  username:        v => {
    if (!v?.trim()) return 'El usuario es requerido.'
    if (v.trim().length < 3) return 'Mínimo 3 caracteres.'
    if (!/^[a-z0-9_\-.]+$/.test(v.trim().toLowerCase())) return 'Solo letras, números, puntos, guiones y _'
    return null
  },
  password: v => {
    if (!v) return 'La contraseña es requerida.'
    if (v.length < 8) return 'Mínimo 8 caracteres.'
    if (!/[A-Z]/.test(v)) return 'Debe tener al menos una mayúscula.'
    if (!/[a-z]/.test(v)) return 'Debe tener al menos una minúscula.'
    if (!/[0-9]/.test(v)) return 'Debe tener al menos un número.'
    return null
  },
}

const reglasEditar = {
  nombres:      reglas.nombres,
  apellidos:    reglas.apellidos,
  especialidad: v => (!v?.trim() ? 'La especialidad es requerida.' : null),
  email:        v => reglas.email(v) ?? (!v?.trim() ? 'El correo es requerido.' : null),
}

const ESPECIALIDADES = [
  'Medicina General','Pediatría','Cardiología','Neurología','Ortopedia',
  'Ginecología','Dermatología','Psiquiatría','Oncología','Emergenciología',
  'Radiología','Anestesiología','Oftalmología','Urología','Gastroenterología',
]

const FORM_CREAR_INIT = {
  dpi:'', nombres:'', apellidos:'', especialidad:'', numeroColegiado:'',
  email:'', telefono:'', username:'', password:'',
}
const FORM_EDITAR_INIT = { nombres:'', apellidos:'', especialidad:'', email:'', telefono:'' }

export default function Medicos() {
  const { tieneRol } = useAuth()
  const [medicos,   setMedicos]   = useState([])
  const [loading,   setLoading]   = useState(true)
  const [buscar,    setBuscar]    = useState('')
  const [modalCrear, setModalCrear] = useState(false)
  const [modalEditar, setModalEditar] = useState(false)
  const [medicoSel, setMedicoSel]  = useState(null)
  const [formCrear, setFormCrear]  = useState(FORM_CREAR_INIT)
  const [formEditar,setFormEditar] = useState(FORM_EDITAR_INIT)
  const [saving,    setSaving]    = useState(false)
  const [alert,     setAlert]     = useState(null)

  const vCrear  = useFormValidacion(reglasCrear)
  const vEditar = useFormValidacion(reglasEditar)

  const fetchMedicos = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/medicos')
      setMedicos(data)
    } catch { setAlert({ type: 'error', msg: 'Error al cargar médicos.' }) }
    setLoading(false)
  }, [])

  useEffect(() => { fetchMedicos() }, [fetchMedicos])

  const medicosFiltrados = medicos.filter(m =>
    `${m.nombres} ${m.apellidos} ${m.especialidad} ${m.numeroColegiado}`
      .toLowerCase().includes(buscar.toLowerCase())
  )

  // ── Crear ──────────────────────────────────
  const abrirCrear = () => {
    setFormCrear(FORM_CREAR_INIT)
    vCrear.resetValidacion()
    setAlert(null)
    setModalCrear(true)
  }

  const handleCrear = async () => {
    if (!vCrear.validarTodo(formCrear)) {
      setAlert({ type: 'error', msg: 'Corrige los errores antes de continuar.' })
      return
    }
    setSaving(true); setAlert(null)
    try {
      await api.post('/medicos', formCrear)
      setModalCrear(false)
      setAlert({ type: 'success', msg: 'Médico registrado correctamente.' })
      fetchMedicos()
    } catch (err) {
      const d = err.response?.data
      setAlert({ type: 'error', msg: d?.detalles?.join(' · ') || d?.error || 'Error al guardar.' })
    }
    setSaving(false)
  }

  // ── Editar ─────────────────────────────────
  const abrirEditar = (medico) => {
    setMedicoSel(medico)
    setFormEditar({
      nombres:     medico.nombres,
      apellidos:   medico.apellidos,
      especialidad:medico.especialidad,
      email:       medico.email,
      telefono:    medico.telefono || '',
    })
    vEditar.resetValidacion()
    setAlert(null)
    setModalEditar(true)
  }

  const handleEditar = async () => {
    if (!vEditar.validarTodo(formEditar)) {
      setAlert({ type: 'error', msg: 'Corrige los errores antes de continuar.' })
      return
    }
    setSaving(true); setAlert(null)
    try {
      await api.put(`/medicos/${medicoSel.id}`, formEditar)
      setModalEditar(false)
      setAlert({ type: 'success', msg: 'Médico actualizado correctamente.' })
      fetchMedicos()
    } catch (err) {
      const d = err.response?.data
      setAlert({ type: 'error', msg: d?.detalles?.join(' · ') || d?.error || 'Error al actualizar.' })
    }
    setSaving(false)
  }

  // ── Desactivar ─────────────────────────────
  const handleDesactivar = async (medico) => {
    if (!confirm(`¿Desactivar al Dr. ${medico.nombres} ${medico.apellidos}? También se desactivará su usuario.`)) return
    try {
      await api.delete(`/medicos/${medico.id}`)
      setAlert({ type: 'success', msg: 'Médico desactivado.' })
      fetchMedicos()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'Error al desactivar.' })
    }
  }

  // ── Helpers de cambio de campo ──────────────
  const changeCrear  = (n, v) => { setFormCrear(p => ({ ...p, [n]: v }));  vCrear.onChange(n, v)  }
  const blurCrear    = (n, v) => vCrear.onBlur(n, v)
  const changeEditar = (n, v) => { setFormEditar(p => ({ ...p, [n]: v })); vEditar.onChange(n, v) }
  const blurEditar   = (n, v) => vEditar.onBlur(n, v)

  return (
    <div className="space-y-4">
      {/* Cabecera */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily:"'Playfair Display',serif" }}>
            Médicos
          </h2>
          <p className="text-sm text-slate-400">{medicos.length} médicos activos</p>
        </div>
        {tieneRol('ADMIN') && (
          <button className="btn-primary" onClick={abrirCrear}>+ Nuevo médico</button>
        )}
      </div>

      {alert && <Alert type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />}

      {/* Buscador */}
      <div className="card p-3">
        <input className="input" placeholder="Buscar por nombre, especialidad o colegiado..."
          value={buscar} onChange={e => setBuscar(e.target.value)} />
      </div>

      {/* Tarjetas de médicos */}
      {loading ? <Spinner /> : medicosFiltrados.length === 0 ? (
        <EmptyState icon="🩺" title="Sin médicos" description="No se encontraron médicos con ese criterio." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {medicosFiltrados.map(m => (
            <div key={m.id} className="card hover:shadow-md transition-shadow">
              {/* Header tarjeta */}
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shrink-0"
                     style={{ background: 'linear-gradient(135deg, #162d5e, #0d9488)' }}>
                  {m.nombres[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-800 text-sm truncate">
                    Dr. {m.nombres} {m.apellidos}
                  </p>
                  <span className="text-xs text-teal-600 font-medium">{m.especialidad}</span>
                </div>
              </div>

              {/* Info */}
              <div className="space-y-1 text-xs text-slate-500 mb-3">
                <p>Colegiado: <span className="font-mono font-medium text-slate-700">{m.numeroColegiado}</span></p>
                <p>{m.email}</p>
                {m.telefono && <p>{m.telefono}</p>}
                {m.usuario && (
                  <p>Usuario: <span className="font-mono text-slate-700">{m.usuario.username}</span></p>
                )}
                {!m.usuario && (
                  <p className="text-amber-500">⚠ Sin usuario asignado</p>
                )}
              </div>

              {/* Acciones */}
              {tieneRol('ADMIN') && (
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => abrirEditar(m)}
                    className="flex-1 text-xs py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium transition-colors"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => handleDesactivar(m)}
                    className="flex-1 text-xs py-1.5 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 font-medium transition-colors"
                  >
                    Desactivar
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Modal Crear Médico ── */}
      <Modal open={modalCrear} onClose={() => setModalCrear(false)} title="Registrar nuevo médico" size="lg">
        {alert?.type === 'error' && <div className="mb-4"><Alert type="error" message={alert.msg} /></div>}

        <div className="space-y-1 mb-3 p-3 rounded-lg bg-navy-900 border border-blue-900/50"
             style={{ background: '#0a1628' }}>
          <p className="text-xs font-semibold text-teal-300">ℹ Información</p>
          <p className="text-xs text-blue-200/70">
            Al registrar un médico se crea automáticamente su usuario del sistema con rol MEDICO.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <CampoFormulario label="DPI" name="dpi" value={formCrear.dpi} required
            placeholder="1234567890123" hint="13 dígitos sin espacios"
            error={vCrear.errores.dpi} onChange={changeCrear} onBlur={blurCrear} />

          <CampoFormulario label="Número Colegiado" name="numeroColegiado" value={formCrear.numeroColegiado} required
            placeholder="COL-12345"
            error={vCrear.errores.numeroColegiado} onChange={changeCrear} onBlur={blurCrear} />

          <CampoFormulario label="Nombres" name="nombres" value={formCrear.nombres} required
            placeholder="Juan Carlos"
            error={vCrear.errores.nombres} onChange={changeCrear} onBlur={blurCrear} />

          <CampoFormulario label="Apellidos" name="apellidos" value={formCrear.apellidos} required
            placeholder="Pérez López"
            error={vCrear.errores.apellidos} onChange={changeCrear} onBlur={blurCrear} />

          <CampoFormulario label="Especialidad" name="especialidad" value={formCrear.especialidad} required
            as="select" error={vCrear.errores.especialidad} onChange={changeCrear} onBlur={blurCrear}>
            <option value="">— Seleccionar —</option>
            {ESPECIALIDADES.map(e => <option key={e} value={e}>{e}</option>)}
          </CampoFormulario>

          <CampoFormulario label="Teléfono" name="telefono" value={formCrear.telefono}
            placeholder="55551234" hint="8 dígitos (opcional)"
            error={vCrear.errores.telefono} onChange={changeCrear} onBlur={blurCrear} />

          <div className="sm:col-span-2">
            <CampoFormulario label="Correo electrónico" name="email" value={formCrear.email} required
              type="email" placeholder="dr.perez@hospital.gt"
              error={vCrear.errores.email} onChange={changeCrear} onBlur={blurCrear} />
          </div>

          {/* Separador credenciales */}
          <div className="sm:col-span-2 pt-1">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-2">
              Credenciales de acceso al sistema
            </p>
          </div>

          <CampoFormulario label="Nombre de usuario" name="username" value={formCrear.username} required
            placeholder="dr.perez" hint="Solo minúsculas, números y _"
            error={vCrear.errores.username} onChange={changeCrear} onBlur={blurCrear} />

          <CampoFormulario label="Contraseña" name="password" value={formCrear.password} required
            type="password" placeholder="Mínimo 8 car., 1 mayúscula, 1 número"
            error={vCrear.errores.password} onChange={changeCrear} onBlur={blurCrear} />
        </div>

        <p className="text-xs text-slate-400 mt-3"><span className="text-red-400">*</span> Campos requeridos</p>

        <div className="flex justify-end gap-3 mt-4">
          <button className="btn-secondary" onClick={() => setModalCrear(false)}>Cancelar</button>
          <button className="btn-teal" onClick={handleCrear} disabled={saving}>
            {saving ? 'Registrando...' : 'Registrar médico'}
          </button>
        </div>
      </Modal>

      {/* ── Modal Editar Médico ── */}
      <Modal open={modalEditar} onClose={() => setModalEditar(false)}
        title={`Editar: Dr. ${medicoSel?.nombres} ${medicoSel?.apellidos}`} size="md">
        {alert?.type === 'error' && <div className="mb-4"><Alert type="error" message={alert.msg} /></div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <CampoFormulario label="Nombres" name="nombres" value={formEditar.nombres} required
            error={vEditar.errores.nombres} onChange={changeEditar} onBlur={blurEditar} />

          <CampoFormulario label="Apellidos" name="apellidos" value={formEditar.apellidos} required
            error={vEditar.errores.apellidos} onChange={changeEditar} onBlur={blurEditar} />

          <CampoFormulario label="Especialidad" name="especialidad" value={formEditar.especialidad} required
            as="select" error={vEditar.errores.especialidad} onChange={changeEditar} onBlur={blurEditar}>
            <option value="">— Seleccionar —</option>
            {ESPECIALIDADES.map(e => <option key={e} value={e}>{e}</option>)}
          </CampoFormulario>

          <CampoFormulario label="Teléfono" name="telefono" value={formEditar.telefono}
            placeholder="55551234" hint="8 dígitos (opcional)"
            error={vEditar.errores.telefono} onChange={changeEditar} onBlur={blurEditar} />

          <div className="sm:col-span-2">
            <CampoFormulario label="Correo electrónico" name="email" value={formEditar.email} required
              type="email" error={vEditar.errores.email} onChange={changeEditar} onBlur={blurEditar} />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button className="btn-secondary" onClick={() => setModalEditar(false)}>Cancelar</button>
          <button className="btn-teal" onClick={handleEditar} disabled={saving}>
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </Modal>
    </div>
  )
}