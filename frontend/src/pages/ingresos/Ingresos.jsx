import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import { Modal, Spinner, EmptyState, EstadoIngresoBadge, Alert } from '../../components/ui/index.jsx'
import api from '../../utils/api.js'

const FORM_INIT = { pacienteId:'', areaId:'', motivoIngreso:'', cama:'' }

export default function Ingresos() {
  const { tieneRol } = useAuth()
  const [ingresos,  setIngresos]  = useState([])
  const [areas,     setAreas]     = useState([])
  const [pacientes, setPacientes] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [modal,     setModal]     = useState(false)
  const [form,      setForm]      = useState(FORM_INIT)
  const [saving,    setSaving]    = useState(false)
  const [alert,     setAlert]     = useState(null)

  const fetchIngresos = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/ingresos')
      setIngresos(data)
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => { fetchIngresos() }, [fetchIngresos])

  useEffect(() => {
    Promise.all([
      api.get('/ingresos/areas'),
      api.get('/pacientes', { params: { limit: 200 } }),
    ]).then(([a, p]) => { setAreas(a.data); setPacientes(p.data.data) })
    .catch(() => {})
  }, [])

  const handleSave = async () => {
    if (!form.pacienteId || !form.areaId || !form.motivoIngreso) {
      setAlert({ type: 'error', msg: 'Paciente, área y motivo son requeridos.' }); return
    }
    setSaving(true)
    try {
      await api.post('/ingresos', form)
      setModal(false); setForm(FORM_INIT)
      setAlert({ type: 'success', msg: 'Ingreso registrado correctamente.' })
      fetchIngresos()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'Error al registrar ingreso.' })
    }
    setSaving(false)
  }

  const handleAlta = async (ingresoId, estado) => {
    if (!confirm(`¿Dar ${estado.toLowerCase()} a este paciente?`)) return
    try {
      await api.patch(`/ingresos/${ingresoId}/alta`, { estado })
      setAlert({ type: 'success', msg: 'Alta registrada.' })
      fetchIngresos()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'Error al registrar alta.' })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily:"'Playfair Display',serif" }}>
            Ingresos Hospitalarios
          </h2>
          <p className="text-sm text-slate-400">{ingresos.filter(i => i.estado === 'ACTIVO').length} pacientes actualmente hospitalizados</p>
        </div>
        {tieneRol('ADMIN','MEDICO','RECEPCIONISTA') && (
          <button className="btn-primary" onClick={() => { setModal(true); setAlert(null) }}>+ Nuevo ingreso</button>
        )}
      </div>

      {alert && <Alert type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />}

      <div className="card p-0 overflow-y-auto max-h-96">
        {loading ? <Spinner /> : ingresos.length === 0 ? (
          <EmptyState icon="🛏" title="Sin ingresos activos" />
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>{['Paciente','Área','Cama','Ingreso','Estado','Acciones'].map(h => <th key={h} className="table-header">{h}</th>)}</tr>
            </thead>
            <tbody>
              {ingresos.map(i => (
                <tr key={i.id} className="hover:bg-slate-50">
                  <td className="table-cell font-medium">{i.paciente?.nombres} {i.paciente?.apellidos}</td>
                  <td className="table-cell">{i.area?.nombre}<br /><span className="text-xs text-slate-400">Piso {i.area?.piso}</span></td>
                  <td className="table-cell">{i.cama || '—'}</td>
                  <td className="table-cell text-xs">{new Date(i.fechaIngreso).toLocaleDateString('es-GT')}</td>
                  <td className="table-cell"><EstadoIngresoBadge estado={i.estado} /></td>
                  <td className="table-cell">
                    {i.estado === 'ACTIVO' && tieneRol('ADMIN','MEDICO') && (
                      <div className="flex gap-2">
                        <button onClick={() => handleAlta(i.id, 'ALTA')} className="text-xs text-blue-600 hover:text-blue-700 font-medium">Alta</button>
                        <button onClick={() => handleAlta(i.id, 'TRASLADO')} className="text-xs text-amber-600 hover:text-amber-700 font-medium">Traslado</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="Registrar ingreso hospitalario" size="md">
        {alert?.type === 'error' && <div className="mb-4"><Alert type="error" message={alert.msg} /></div>}
        <div className="space-y-4">
          <div>
            <label className="label">Paciente *</label>
            <select className="input" value={form.pacienteId} onChange={e => setForm(p => ({ ...p, pacienteId: e.target.value }))}>
              <option value="">— Seleccionar paciente —</option>
              {pacientes.map(p => <option key={p.id} value={p.id}>{p.nombres} {p.apellidos}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Área *</label>
              <select className="input" value={form.areaId} onChange={e => setForm(p => ({ ...p, areaId: e.target.value }))}>
                <option value="">— Seleccionar área —</option>
                {areas.map(a => <option key={a.id} value={a.id}>{a.nombre} (cap. {a.capacidad})</option>)}
              </select>
            </div>
            <div>
              <label className="label">Cama</label>
              <input className="input" placeholder="ej. A-3" value={form.cama} onChange={e => setForm(p => ({ ...p, cama: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="label">Motivo de ingreso *</label>
            <textarea className="input resize-none" rows={3} value={form.motivoIngreso}
              onChange={e => setForm(p => ({ ...p, motivoIngreso: e.target.value }))} />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button className="btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
          <button className="btn-teal" onClick={handleSave} disabled={saving}>{saving ? 'Registrando...' : 'Registrar ingreso'}</button>
        </div>
      </Modal>
    </div>
  )
}
