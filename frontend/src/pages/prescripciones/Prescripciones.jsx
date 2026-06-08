import { useEffect, useState } from 'react'
import { Modal, Spinner, EmptyState, Alert } from '../../components/ui/index.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import api from '../../utils/api.js'

const FORM_INIT = {
  diagnosticoId: '', medicoId: '', medicamentoId: '',
  dosis: '', frecuencia: '', duracionDias: '', instrucciones: ''
}

export function Prescripciones() {
  const { tieneRol } = useAuth()
  const [data,       setData]       = useState([])
  const [loading,    setLoading]    = useState(true)
  const [modal,      setModal]      = useState(false)
  const [form,       setForm]       = useState(FORM_INIT)
  const [saving,     setSaving]     = useState(false)
  const [alert,      setAlert]      = useState(null)
  const [medicos,    setMedicos]    = useState([])
  const [medicamentos, setMedicamentos] = useState([])

  const cargar = async () => {
    setLoading(true)
    try {
      const [presc, meds, docs] = await Promise.all([
        api.get('/prescripciones'),
        api.get('/medicamentos'),
        api.get('/medicos'),
      ])
      setData(presc.data)
      setMedicamentos(meds.data)
      setMedicos(docs.data)
    } catch { }
    setLoading(false)
  }

  useEffect(() => { cargar() }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      await api.post('/prescripciones', form)
      setModal(false)
      setForm(FORM_INIT)
      setAlert({ type: 'success', msg: 'Prescripción registrada.' })
      cargar()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'Error al guardar.' })
    }
    setSaving(false)
  }

  const campo = (key, isNum = false) => (e) =>
    setForm(p => ({ ...p, [key]: isNum ? Number(e.target.value) : e.target.value }))

  const frecuencias = ['Cada 6 horas', 'Cada 8 horas', 'Cada 12 horas', 'Una vez al día', 'Según necesidad']

  return (
    <div className="space-y-4">

      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily:"'Playfair Display',serif" }}>
            Prescripciones
          </h2>
          <p className="text-sm text-slate-400">{data.length} registros</p>
        </div>
        {tieneRol('ADMIN', 'MEDICO') && (
          <button className="btn-primary" onClick={() => setModal(true)}>+ Nueva prescripción</button>
        )}
      </div>

      {alert && <Alert type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />}

      {/* Tabla */}
      <div className="card p-0 overflow-y-auto max-h-96">
        {loading ? <Spinner /> : data.length === 0 ? (
          <EmptyState icon="💊" title="Sin prescripciones" />
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                {['Paciente', 'Medicamento', 'Dosis', 'Frecuencia', 'Duración', 'Médico'].map(h => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map(p => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="table-cell font-medium text-sm">
                    {p.diagnostico?.paciente
                      ? `${p.diagnostico.paciente.nombres} ${p.diagnostico.paciente.apellidos}`
                      : '—'}
                  </td>
                  <td className="table-cell">
                    <p className="font-medium text-sm">{p.medicamento.nombre}</p>
                    <p className="text-slate-400 text-xs">{p.medicamento.presentacion}</p>
                  </td>
                  <td className="table-cell text-sm">{p.dosis}</td>
                  <td className="table-cell text-sm">{p.frecuencia}</td>
                  <td className="table-cell text-sm tabular-nums">{p.duracionDias} días</td>
                  <td className="table-cell text-xs text-slate-500">
                    {p.medico ? `${p.medico.nombres} ${p.medico.apellidos}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal: crear prescripción */}
      <Modal open={modal} onClose={() => setModal(false)} title="Nueva prescripción" size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">ID Diagnóstico *</label>
              <input className="input" type="number" value={form.diagnosticoId} onChange={campo('diagnosticoId', true)} />
            </div>
            <div>
              <label className="label">Médico *</label>
              <select className="input" value={form.medicoId} onChange={campo('medicoId', true)}>
                <option value="">Seleccionar...</option>
                {medicos.map(m => (
                  <option key={m.id} value={m.id}>{m.nombres} {m.apellidos}</option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">Medicamento *</label>
              <select className="input" value={form.medicamentoId} onChange={campo('medicamentoId', true)}>
                <option value="">Seleccionar...</option>
                {medicamentos.map(m => (
                  <option key={m.id} value={m.id}>{m.nombre} — {m.concentracion}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Dosis *</label>
              <input className="input" placeholder="Ej: 1 tableta" value={form.dosis} onChange={campo('dosis')} />
            </div>
            <div>
              <label className="label">Frecuencia *</label>
              <select className="input" value={form.frecuencia} onChange={campo('frecuencia')}>
                <option value="">Seleccionar...</option>
                {frecuencias.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Duración (días) *</label>
              <input className="input" type="number" min={1} value={form.duracionDias} onChange={campo('duracionDias', true)} />
            </div>
          </div>
          <div>
            <label className="label">Instrucciones adicionales</label>
            <textarea className="input" rows={2} value={form.instrucciones} onChange={campo('instrucciones')} />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button className="btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
          <button className="btn-teal" onClick={handleSave} disabled={saving}>
            {saving ? 'Guardando...' : 'Registrar'}
          </button>
        </div>
      </Modal>
    </div>
  )
}

export default Prescripciones