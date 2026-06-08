import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import { Modal, Spinner, EmptyState, Alert } from '../../components/ui/index.jsx'
import CampoFormulario from '../../components/ui/CampoFormulario.jsx'
import { useFormValidacion, reglas } from '../../hooks/useFormValidacion.js'
import api from '../../utils/api.js'

// ── Reglas específicas para enfermeros ────────
const reglasCrear = {
  dpi:      reglas.dpi,
  nombres:  reglas.nombres,
  apellidos:reglas.apellidos,
  areaId:   v => (!v ? 'El área es requerida.' : null),
  turno:    v => {
    const turnos = ['MAÑANA', 'TARDE', 'NOCHE']
    return (!v || !turnos.includes(v.toUpperCase())) ? 'Selecciona un turno válido.' : null
  },
  username: v => {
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
  nombres:  reglas.nombres,
  apellidos:reglas.apellidos,
  areaId:   v => (!v ? 'El área es requerida.' : null),
  turno:    v => {
    const turnos = ['MAÑANA', 'TARDE', 'NOCHE']
    return (!v || !turnos.includes(v.toUpperCase())) ? 'Selecciona un turno válido.' : null
  },
}

const TURNOS = ['MAÑANA', 'TARDE', 'NOCHE']

const BADGE_TURNO = {
  'MAÑANA': 'bg-amber-100 text-amber-700',
  'TARDE':  'bg-blue-100 text-blue-700',
  'NOCHE':  'bg-purple-100 text-purple-700',
}

const FORM_CREAR_INIT  = { dpi:'', nombres:'', apellidos:'', areaId:'', turno:'', username:'', password:'' }
const FORM_EDITAR_INIT = { nombres:'', apellidos:'', areaId:'', turno:'' }

export default function Enfermeros() {
  const { tieneRol } = useAuth()
  const [enfermeros,  setEnfermeros]  = useState([])
  const [areas,       setAreas]       = useState([])
  const [loading,     setLoading]     = useState(true)
  const [buscar,      setBuscar]      = useState('')
  const [filtroTurno, setFiltroTurno] = useState('')
  const [modalCrear,  setModalCrear]  = useState(false)
  const [modalEditar, setModalEditar] = useState(false)
  const [enfSel,      setEnfSel]      = useState(null)
  const [formCrear,   setFormCrear]   = useState(FORM_CREAR_INIT)
  const [formEditar,  setFormEditar]  = useState(FORM_EDITAR_INIT)
  const [saving,      setSaving]      = useState(false)
  const [alert,       setAlert]       = useState(null)

  const vCrear  = useFormValidacion(reglasCrear)
  const vEditar = useFormValidacion(reglasEditar)

  const fetchEnfermeros = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/enfermeros')
      setEnfermeros(data)
    } catch { setAlert({ type: 'error', msg: 'Error al cargar enfermeros.' }) }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchEnfermeros()
    api.get('/ingresos/areas').then(r => setAreas(r.data)).catch(() => {})
  }, [fetchEnfermeros])

  const filtrados = enfermeros.filter(e => {
    const textMatch = `${e.nombres} ${e.apellidos} ${e.area?.nombre ?? ''}`
      .toLowerCase().includes(buscar.toLowerCase())
    const turnoMatch = !filtroTurno || e.turno === filtroTurno
    return textMatch && turnoMatch
  })

  // ── Crear ──────────────────────────────────
  const abrirCrear = () => {
    setFormCrear(FORM_CREAR_INIT)
    vCrear.resetValidacion()
    setAlert(null)
    setModalCrear(true)
  }

  const handleCrear = async () => {
    if (!vCrear.validarTodo(formCrear)) {
      setAlert({ type: 'error', msg: 'Corrige los errores antes de continuar.' }); return
    }
    setSaving(true); setAlert(null)
    try {
      await api.post('/enfermeros', formCrear)
      setModalCrear(false)
      setAlert({ type: 'success', msg: 'Enfermero registrado correctamente.' })
      fetchEnfermeros()
    } catch (err) {
      const d = err.response?.data
      setAlert({ type: 'error', msg: d?.detalles?.join(' · ') || d?.error || 'Error al guardar.' })
    }
    setSaving(false)
  }

  // ── Editar ─────────────────────────────────
  const abrirEditar = (enf) => {
    setEnfSel(enf)
    setFormEditar({ nombres: enf.nombres, apellidos: enf.apellidos, areaId: enf.areaId?.toString() || '', turno: enf.turno })
    vEditar.resetValidacion()
    setAlert(null)
    setModalEditar(true)
  }

  const handleEditar = async () => {
    if (!vEditar.validarTodo(formEditar)) {
      setAlert({ type: 'error', msg: 'Corrige los errores antes de continuar.' }); return
    }
    setSaving(true); setAlert(null)
    try {
      await api.put(`/enfermeros/${enfSel.id}`, formEditar)
      setModalEditar(false)
      setAlert({ type: 'success', msg: 'Enfermero actualizado correctamente.' })
      fetchEnfermeros()
    } catch (err) {
      const d = err.response?.data
      setAlert({ type: 'error', msg: d?.detalles?.join(' · ') || d?.error || 'Error al actualizar.' })
    }
    setSaving(false)
  }

  // ── Desactivar ─────────────────────────────
  const handleDesactivar = async (enf) => {
    if (!confirm(`¿Desactivar a ${enf.nombres} ${enf.apellidos}? También se desactivará su usuario.`)) return
    try {
      await api.delete(`/enfermeros/${enf.id}`)
      setAlert({ type: 'success', msg: 'Enfermero desactivado.' })
      fetchEnfermeros()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'Error al desactivar.' })
    }
  }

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
            Enfermeros
          </h2>
          <p className="text-sm text-slate-400">{enfermeros.length} enfermeros activos</p>
        </div>
        {tieneRol('ADMIN') && (
          <button className="btn-primary" onClick={abrirCrear}>+ Nuevo enfermero</button>
        )}
      </div>

      {alert && <Alert type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />}

      {/* Filtros */}
      <div className="card p-3 flex flex-wrap gap-3">
        <div className="flex-1 min-w-48">
          <input className="input" placeholder="Buscar por nombre o área..."
            value={buscar} onChange={e => setBuscar(e.target.value)} />
        </div>
        <div className="w-40">
          <select className="input" value={filtroTurno} onChange={e => setFiltroTurno(e.target.value)}>
            <option value="">Todos los turnos</option>
            {TURNOS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      {/* Tarjetas */}
      {loading ? <Spinner /> : filtrados.length === 0 ? (
        <EmptyState icon="👩‍⚕️" title="Sin enfermeros" description="No se encontraron enfermeros con ese criterio." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtrados.map(e => (
            <div key={e.id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shrink-0"
                     style={{ background: 'linear-gradient(135deg, #5b21b6, #0d9488)' }}>
                  {e.nombres[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-800 text-sm truncate">
                    {e.nombres} {e.apellidos}
                  </p>
                  <span className={`badge text-xs ${BADGE_TURNO[e.turno] ?? 'badge-gray'}`}>
                    Turno {e.turno}
                  </span>
                </div>
              </div>

              <div className="space-y-1 text-xs text-slate-500 mb-3">
                <p>Área: <span className="font-medium text-slate-700">{e.area?.nombre ?? '—'}</span></p>
                {e.usuario
                  ? <p>Usuario: <span className="font-mono text-slate-700">{e.usuario.username}</span></p>
                  : <p className="text-amber-500">⚠ Sin usuario asignado</p>
                }
              </div>

              {tieneRol('ADMIN') && (
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <button onClick={() => abrirEditar(e)}
                    className="flex-1 text-xs py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium transition-colors">
                    Editar
                  </button>
                  <button onClick={() => handleDesactivar(e)}
                    className="flex-1 text-xs py-1.5 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 font-medium transition-colors">
                    Desactivar
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Modal Crear Enfermero ── */}
      <Modal open={modalCrear} onClose={() => setModalCrear(false)} title="Registrar nuevo enfermero" size="lg">
        {alert?.type === 'error' && <div className="mb-4"><Alert type="error" message={alert.msg} /></div>}

        <div className="space-y-1 mb-3 p-3 rounded-lg" style={{ background: '#0a1628' }}>
          <p className="text-xs font-semibold text-teal-300">ℹ Información</p>
          <p className="text-xs text-blue-200/70">
            Al registrar un enfermero se crea automáticamente su usuario del sistema con rol ENFERMERO.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <CampoFormulario label="DPI" name="dpi" value={formCrear.dpi} required
            placeholder="1234567890123" hint="13 dígitos sin espacios"
            error={vCrear.errores.dpi} onChange={changeCrear} onBlur={blurCrear} />

          <div /> {/* spacer */}

          <CampoFormulario label="Nombres" name="nombres" value={formCrear.nombres} required
            error={vCrear.errores.nombres} onChange={changeCrear} onBlur={blurCrear} />

          <CampoFormulario label="Apellidos" name="apellidos" value={formCrear.apellidos} required
            error={vCrear.errores.apellidos} onChange={changeCrear} onBlur={blurCrear} />

          <CampoFormulario label="Área" name="areaId" value={formCrear.areaId} required
            as="select" error={vCrear.errores.areaId} onChange={changeCrear} onBlur={blurCrear}>
            <option value="">— Seleccionar área —</option>
            {areas.map(a => <option key={a.id} value={a.id}>{a.nombre} (Piso {a.piso})</option>)}
          </CampoFormulario>

          <CampoFormulario label="Turno" name="turno" value={formCrear.turno} required
            as="select" error={vCrear.errores.turno} onChange={changeCrear} onBlur={blurCrear}>
            <option value="">— Seleccionar turno —</option>
            {TURNOS.map(t => <option key={t} value={t}>{t}</option>)}
          </CampoFormulario>

          {/* Credenciales */}
          <div className="sm:col-span-2 pt-1">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-2">
              Credenciales de acceso al sistema
            </p>
          </div>

          <CampoFormulario label="Nombre de usuario" name="username" value={formCrear.username} required
            placeholder="enf.garcia" hint="Solo minúsculas, números y _"
            error={vCrear.errores.username} onChange={changeCrear} onBlur={blurCrear} />

          <CampoFormulario label="Contraseña" name="password" value={formCrear.password} required
            type="password" placeholder="Mínimo 8 car., 1 mayúscula, 1 número"
            error={vCrear.errores.password} onChange={changeCrear} onBlur={blurCrear} />
        </div>

        <p className="text-xs text-slate-400 mt-3"><span className="text-red-400">*</span> Campos requeridos</p>

        <div className="flex justify-end gap-3 mt-4">
          <button className="btn-secondary" onClick={() => setModalCrear(false)}>Cancelar</button>
          <button className="btn-teal" onClick={handleCrear} disabled={saving}>
            {saving ? 'Registrando...' : 'Registrar enfermero'}
          </button>
        </div>
      </Modal>

      {/* ── Modal Editar Enfermero ── */}
      <Modal open={modalEditar} onClose={() => setModalEditar(false)}
        title={`Editar: ${enfSel?.nombres} ${enfSel?.apellidos}`} size="md">
        {alert?.type === 'error' && <div className="mb-4"><Alert type="error" message={alert.msg} /></div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <CampoFormulario label="Nombres" name="nombres" value={formEditar.nombres} required
            error={vEditar.errores.nombres} onChange={changeEditar} onBlur={blurEditar} />

          <CampoFormulario label="Apellidos" name="apellidos" value={formEditar.apellidos} required
            error={vEditar.errores.apellidos} onChange={changeEditar} onBlur={blurEditar} />

          <CampoFormulario label="Área" name="areaId" value={formEditar.areaId} required
            as="select" error={vEditar.errores.areaId} onChange={changeEditar} onBlur={blurEditar}>
            <option value="">— Seleccionar área —</option>
            {areas.map(a => <option key={a.id} value={a.id.toString()}>{a.nombre} (Piso {a.piso})</option>)}
          </CampoFormulario>

          <CampoFormulario label="Turno" name="turno" value={formEditar.turno} required
            as="select" error={vEditar.errores.turno} onChange={changeEditar} onBlur={blurEditar}>
            <option value="">— Seleccionar turno —</option>
            {TURNOS.map(t => <option key={t} value={t}>{t}</option>)}
          </CampoFormulario>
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