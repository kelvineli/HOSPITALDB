import { useEffect, useState } from 'react'
import { Modal, Spinner, EmptyState, Alert } from '../../components/ui/index.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import api from '../../utils/api.js'

const FORM_INIT = { pacienteId: '', citaId: '', descripcion: '', codigoCIE10: '' }

export function Diagnosticos() {
  const { tieneRol } = useAuth()
  const [data,     setData]    = useState([])
  const [loading,  setLoading] = useState(true)
  const [modal,    setModal]   = useState(false)
  const [form,     setForm]    = useState(FORM_INIT)
  const [saving,   setSaving]  = useState(false)
  const [alert,    setAlert]   = useState(null)
  const [detalle,  setDetalle] = useState(null) // diagnóstico seleccionado

  const cargar = async () => {
    setLoading(true)
    try {
      const { data: d } = await api.get('/diagnosticos')
      setData(d)
    } catch { }
    setLoading(false)
  }

  useEffect(() => { cargar() }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      await api.post('/diagnosticos', form)
      setModal(false)
      setForm(FORM_INIT)
      setAlert({ type: 'success', msg: 'Diagnóstico registrado.' })
      cargar()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'Error al guardar.' })
    }
    setSaving(false)
  }

  const campo = (key) => (e) => setForm(p => ({ ...p, [key]: e.target.value }))

  return (
    <div className="space-y-4">

      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily:"'Playfair Display',serif" }}>
            Diagnósticos
          </h2>
          <p className="text-sm text-slate-400">{data.length} registros</p>
        </div>
        {tieneRol('ADMIN', 'MEDICO') && (
          <button className="btn-primary" onClick={() => setModal(true)}>+ Nuevo diagnóstico</button>
        )}
      </div>

      {alert && <Alert type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />}

      {/* Tabla */}
      <div className="card p-0 overflow-y-auto max-h-96">
        {loading ? <Spinner /> : data.length === 0 ? (
          <EmptyState icon="🩺" title="Sin diagnósticos" />
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                {['Paciente', 'Descripción', 'CIE-10', 'Fecha', 'Prescripciones'].map(h => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map(dx => (
                <tr
                  key={dx.id}
                  className="hover:bg-slate-50 cursor-pointer"
                  onClick={() => setDetalle(dx)}
                >
                  <td className="table-cell font-medium">
                    {dx.paciente.nombres} {dx.paciente.apellidos}
                  </td>
                  <td className="table-cell text-slate-600 max-w-xs truncate">{dx.descripcion}</td>
                  <td className="table-cell">
                    {dx.codigoCIE10
                      ? <span className="badge badge-blue">{dx.codigoCIE10}</span>
                      : <span className="text-slate-300 text-xs">—</span>}
                  </td>
                  <td className="table-cell text-slate-500 text-xs tabular-nums">
                    {new Date(dx.fechaDx).toLocaleDateString('es-GT')}
                  </td>
                  <td className="table-cell text-center">
                    <span className="badge badge-gray">{dx.prescripciones?.length ?? 0}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal: crear diagnóstico */}
      <Modal open={modal} onClose={() => setModal(false)} title="Nuevo diagnóstico" size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">ID Paciente *</label>
              <input className="input" type="number" value={form.pacienteId} onChange={campo('pacienteId')} />
            </div>
            <div>
              <label className="label">ID Cita *</label>
              <input className="input" type="number" value={form.citaId} onChange={campo('citaId')} />
            </div>
          </div>
          <div>
            <label className="label">Descripción *</label>
            <textarea className="input" rows={3} value={form.descripcion} onChange={campo('descripcion')} />
          </div>
          <div>
            <label className="label">Código CIE-10</label>
            <input className="input" placeholder="Ej: I10, E11..." value={form.codigoCIE10} onChange={campo('codigoCIE10')} />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button className="btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
          <button className="btn-teal" onClick={handleSave} disabled={saving}>
            {saving ? 'Guardando...' : 'Registrar'}
          </button>
        </div>
      </Modal>

      {/* Modal: detalle del diagnóstico + prescripciones */}
      {detalle && (
        <Modal open={!!detalle} onClose={() => setDetalle(null)} title="Detalle del diagnóstico" size="lg">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="label">Paciente</span>
                <p className="font-medium">{detalle.paciente.nombres} {detalle.paciente.apellidos}</p>
              </div>
              <div>
                <span className="label">Código CIE-10</span>
                <p>{detalle.codigoCIE10 || '—'}</p>
              </div>
              <div className="col-span-2">
                <span className="label">Descripción</span>
                <p className="text-slate-700">{detalle.descripcion}</p>
              </div>
            </div>

            <hr className="border-slate-100" />

            <div>
              <p className="label mb-2">Prescripciones ({detalle.prescripciones?.length ?? 0})</p>
              {detalle.prescripciones?.length === 0 ? (
                <p className="text-slate-400 text-sm">Sin prescripciones registradas.</p>
              ) : (
                <div className="space-y-2">
                  {detalle.prescripciones.map(p => (
                    <div key={p.id} className="bg-slate-50 rounded-lg p-3 text-sm">
                      <p className="font-medium">{p.medicamento.nombre}</p>
                      <p className="text-slate-500">{p.dosis} · {p.frecuencia} · {p.duracionDias} días</p>
                      {p.instrucciones && <p className="text-slate-400 text-xs mt-1">{p.instrucciones}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

export default Diagnosticos