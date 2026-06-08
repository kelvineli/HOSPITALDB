import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { Modal, Spinner, EmptyState, EstadoCitaBadge, Alert } from '../../components/ui/index.jsx'
import api from '../../utils/api.js'

const FORM_INIT = { pacienteId:'', medicoId:'', fechaHora:'', motivo:'' }

export default function Citas() {
  const navigate = useNavigate()
  const { tieneRol } = useAuth()
  const [citas,     setCitas]     = useState([])
  const [medicos,   setMedicos]   = useState([])
  const [pacientes, setPacientes] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [modal,     setModal]     = useState(false)
  const [form,      setForm]      = useState(FORM_INIT)
  const [saving,    setSaving]    = useState(false)
  const [alert,     setAlert]     = useState(null)
  const [filtroFecha, setFiltroFecha] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')
  const [filtroMedico, setFiltroMedico] = useState('')

  const fetchCitas = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (filtroFecha)  params.fecha  = filtroFecha
      if (filtroEstado) params.estado = filtroEstado
      if (filtroMedico) params.medicoId = filtroMedico
      const { data } = await api.get('/citas', { params })
      setCitas(data)
    } catch { setAlert({ type: 'error', msg: 'Error al cargar citas.' }) }
    setLoading(false)
  }, [filtroFecha, filtroEstado, filtroMedico])

  useEffect(() => { fetchCitas() }, [fetchCitas])

  useEffect(() => {
    Promise.all([
      api.get('/medicos'),
      api.get('/pacientes', { params: { limit: 200 } }),
    ]).then(([m, p]) => {
      setMedicos(m.data)
      setPacientes(p.data.data)
    })
  }, [])

  const handleSave = async () => {
    if (!form.pacienteId || !form.medicoId || !form.fechaHora || !form.motivo) {
      setAlert({ type: 'error', msg: 'Todos los campos son requeridos.' })
      return
    }
    setSaving(true)
    try {
      await api.post('/citas', form)
      setModal(false)
      setForm(FORM_INIT)
      setAlert({ type: 'success', msg: 'Cita agendada correctamente.' })
      fetchCitas()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'Error al agendar cita.' })
    }
    setSaving(false)
  }

  const handleCancelar = async (citaId) => {
    if (!confirm('¿Cancelar esta cita?')) return
    try {
      await api.patch(`/citas/${citaId}/cancelar`)
      setAlert({ type: 'success', msg: 'Cita cancelada.' })
      fetchCitas()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'No se pudo cancelar.' })
    }
  }

  const handleCompletar = async (citaId) => {
    try {
      await api.patch(`/citas/${citaId}/estado`, { estado: 'COMPLETADA' })
      setAlert({ type: 'success', msg: 'Cita marcada como completada.' })
      fetchCitas()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'Error.' })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily:"'Playfair Display',serif" }}>
            Citas Médicas
          </h2>
          <p className="text-sm text-slate-400">{citas.length} cita(s) encontradas</p>
        </div>
        {tieneRol('ADMIN','MEDICO','RECEPCIONISTA','ENFERMERO') && (
          <button className="btn-primary" onClick={() => { setModal(true); setAlert(null) }}>
            + Nueva cita
          </button>
        )}
      </div>

      {alert && <Alert type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />}

      {/* Filtros */}
      <div className="card p-3 flex flex-wrap gap-3">
        <div className="flex-1 min-w-40">
          <label className="label">Fecha</label>
          <input className="input" type="date" value={filtroFecha} onChange={e => setFiltroFecha(e.target.value)} />
        </div>
        <div className="flex-1 min-w-40">
          <label className="label">Médico</label>
          <select className="input" value={filtroMedico} onChange={e => setFiltroMedico(e.target.value)}>
            <option value="">Todos</option>
            {medicos.map(m => <option key={m.id} value={m.id}>{m.nombres} {m.apellidos}</option>)}
          </select>
        </div>
        <div className="flex-1 min-w-40">
          <label className="label">Estado</label>
          <select className="input" value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)}>
            <option value="">Todos</option>
            <option value="PROGRAMADA">Programadas</option>
            <option value="COMPLETADA">Completadas</option>
            <option value="CANCELADA">Canceladas</option>
            <option value="NO_ASISTIO">No asistió</option>
          </select>
        </div>
        {(filtroFecha || filtroEstado || filtroMedico) && (
          <div className="flex items-end">
            <button className="btn-secondary" onClick={() => { setFiltroFecha(''); setFiltroEstado(''); setFiltroMedico('') }}>
              Limpiar
            </button>
          </div>
        )}
      </div>

      {/* Lista */}
      <div className="card p-0 overflow-y-auto max-h-96">
        {loading ? <Spinner /> : citas.length === 0 ? (
          <EmptyState icon="📅" title="Sin citas" description="No hay citas con los filtros seleccionados." />
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                {['Fecha y hora', 'Paciente', 'Médico / Especialidad', 'Motivo', 'Estado', ''].map(h =>
                  <th key={h} className="table-header">{h}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {citas.map(c => (
                <tr key={c.id} className="hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => navigate(`/citas/${c.id}`)}>
                  <td className="table-cell text-xs tabular-nums whitespace-nowrap">
                    {new Date(c.fechaHora).toLocaleDateString('es-GT')}<br />
                    <span className="text-slate-400">{new Date(c.fechaHora).toLocaleTimeString('es-GT', { hour:'2-digit', minute:'2-digit' })}</span>
                  </td>
                  <td className="table-cell font-medium">{c.paciente?.nombres} {c.paciente?.apellidos}</td>
                  <td className="table-cell">
                    <span>{c.medico?.nombres} {c.medico?.apellidos}</span><br />
                    <span className="text-xs text-slate-400">{c.medico?.especialidad}</span>
                  </td>
                  <td className="table-cell max-w-xs">
                    <p className="truncate text-sm">{c.motivo}</p>
                  </td>
                  <td className="table-cell"><EstadoCitaBadge estado={c.estado} /></td>
                  <td className="table-cell text-right" onClick={e => e.stopPropagation()}>
                    <button onClick={() => navigate(`/citas/${c.id}`)} className="text-teal-600 hover:text-teal-700 text-xs font-medium">
                      Ver detalles →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal nueva cita */}
      <Modal open={modal} onClose={() => setModal(false)} title="Agendar nueva cita" size="md">
        {alert?.type === 'error' && <div className="mb-4"><Alert type="error" message={alert.msg} /></div>}
        <div className="space-y-4">
          <div>
            <label className="label">Paciente *</label>
            <select className="input" value={form.pacienteId} onChange={e => setForm(p => ({ ...p, pacienteId: e.target.value }))}>
              <option value="">— Seleccionar paciente —</option>
              {pacientes.map(p => <option key={p.id} value={p.id}>{p.nombres} {p.apellidos}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Médico *</label>
            <select className="input" value={form.medicoId} onChange={e => setForm(p => ({ ...p, medicoId: e.target.value }))}>
              <option value="">— Seleccionar médico —</option>
              {medicos.map(m => <option key={m.id} value={m.id}>{m.nombres} {m.apellidos} — {m.especialidad}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Fecha y hora *</label>
            <input className="input" type="datetime-local" value={form.fechaHora}
              onChange={e => setForm(p => ({ ...p, fechaHora: e.target.value }))} />
          </div>
          <div>
            <label className="label">Motivo de consulta *</label>
            <textarea className="input resize-none" rows={3} placeholder="Describe el motivo de la cita..."
              value={form.motivo} onChange={e => setForm(p => ({ ...p, motivo: e.target.value }))} />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button className="btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
          <button className="btn-teal" onClick={handleSave} disabled={saving}>
            {saving ? 'Agendando...' : 'Agendar cita'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
