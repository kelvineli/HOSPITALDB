import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { Spinner, Alert, EstadoCitaBadge, EstadoIngresoBadge, Modal } from '../../components/ui/index.jsx'
import api from '../../utils/api.js'

const TAB = { citas: 'Citas', ingresos: 'Ingresos', diagnosticos: 'Diagnósticos' }

export default function PacienteDetalle() {
  const { id }     = useParams()
  const navigate   = useNavigate()
  const { tieneRol } = useAuth()
  const [paciente, setPaciente] = useState(null)
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState('')
  const [tab,      setTab]      = useState('citas')
  const [deleting, setDeleting] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [editForm, setEditForm] = useState(null)
  const [saving,   setSaving]   = useState(false)
  const [validationError, setValidationError] = useState(null)

  useEffect(() => {
    api.get(`/pacientes/${id}`)
      .then(r => {
        setPaciente(r.data)
        setEditForm({
          nombres: r.data.nombres,
          apellidos: r.data.apellidos,
          tipoSangre: r.data.tipoSangre || '',
          telefono: r.data.telefono || '',
          email: r.data.email || '',
          direccion: r.data.direccion || '',
        })
      })
      .catch(() => setError('Paciente no encontrado.'))
      .finally(() => setLoading(false))
  }, [id])

  const handleDelete = async () => {
    if (!confirm('¿Desactivar este paciente? Se mantendrá en el historial.')) return
    setDeleting(true)
    try {
      await api.delete(`/pacientes/${id}`)
      navigate('/pacientes')
    } catch (err) {
      setError(err.response?.data?.error || 'Error al desactivar.')
    }
    setDeleting(false)
  }

  const validarForm = () => {
    const errores = []
    if (!editForm.nombres?.trim()) errores.push('El nombre es requerido.')
    if (!editForm.apellidos?.trim()) errores.push('El apellido es requerido.')
    if (editForm.telefono && !/^\d{8,}$/.test(editForm.telefono.replace(/[^\d]/g, ''))) {
      errores.push('El teléfono debe tener al menos 8 dígitos.')
    }
    if (editForm.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.email)) {
      errores.push('El correo no es válido.')
    }
    return errores
  }

  const handleGuardarEdicion = async () => {
    const errores = validarForm()
    if (errores.length > 0) {
      setValidationError(errores.join(' '))
      return
    }
    
    setSaving(true)
    setValidationError(null)
    try {
      const response = await api.put(`/pacientes/${id}`, editForm)
      setPaciente(prev => ({ ...prev, ...response.data }))
      setEditMode(false)
      setError('')
    } catch (err) {
      const detalles = err.response?.data?.detalles
      if (detalles && Array.isArray(detalles)) {
        setValidationError(detalles.join(' '))
      } else {
        setValidationError(err.response?.data?.error || 'Error al guardar cambios.')
      }
    }
    setSaving(false)
  }

  if (loading) return <Spinner />
  if (error)   return <Alert type="error" message={error} />

  const edad = Math.floor((Date.now() - new Date(paciente.fechaNacimiento)) / (365.25 * 24 * 3600 * 1000))

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Volver */}
      <button onClick={() => navigate('/pacientes')} className="flex items-center gap-1 text-sm text-slate-400 hover:text-teal-600 transition-colors">
        ← Volver a Pacientes
      </button>

      {/* Header paciente */}
      <div className="card flex items-start gap-5">
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-bold text-white shrink-0"
             style={{ background: 'linear-gradient(135deg, #162d5e, #0d9488)' }}>
          {paciente.nombres[0]}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily: "'Playfair Display', serif" }}>
            {paciente.nombres} {paciente.apellidos}
          </h2>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-slate-500">
            <span>{edad} años · Nacido el {new Date(paciente.fechaNacimiento).toLocaleDateString('es-GT')}</span>
            {paciente.tipoSangre && <span className="badge badge-red">{paciente.tipoSangre.replace('_','').replace('POS','+').replace('NEG','-')}</span>}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-slate-400">
            {paciente.telefono && <span>📞 {paciente.telefono}</span>}
            {paciente.email    && <span>✉ {paciente.email}</span>}
            {paciente.dpi      && tieneRol('ADMIN','MEDICO') && <span className="font-mono">DPI: {paciente.dpi}</span>}
          </div>
        </div>
        {tieneRol('ADMIN', 'RECEPCIONISTA') && (
          <div className="flex gap-2">
            <button onClick={() => { setEditMode(true); setValidationError(null) }} className="btn-primary text-xs">
              ✎ Editar
            </button>
            <button onClick={handleDelete} disabled={deleting} className="btn-danger text-xs">
              {deleting ? 'Desactivando...' : 'Desactivar'}
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 flex gap-1">
        {Object.entries(TAB).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px
              ${tab === key ? 'border-teal-500 text-teal-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            {label} <span className="ml-1 text-xs text-slate-300">({paciente[key]?.length ?? 0})</span>
          </button>
        ))}
      </div>

      {/* Contenido tab */}
      <div className="card p-0 overflow-y-auto max-h-96">
        {tab === 'citas' && (
          paciente.citas?.length === 0
            ? <p className="text-sm text-slate-400 text-center py-10">Sin citas registradas</p>
            : <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    {['Fecha', 'Médico', 'Motivo', 'Estado'].map(h => <th key={h} className="table-header">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {paciente.citas.map(c => (
                    <tr key={c.id}>
                      <td className="table-cell text-xs">{new Date(c.fechaHora).toLocaleString('es-GT')}</td>
                      <td className="table-cell">{c.medico?.nombres} {c.medico?.apellidos}</td>
                      <td className="table-cell max-w-xs truncate">{c.motivo}</td>
                      <td className="table-cell"><EstadoCitaBadge estado={c.estado} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
        )}

        {tab === 'ingresos' && (
          paciente.ingresos?.length === 0
            ? <p className="text-sm text-slate-400 text-center py-10">Sin ingresos registrados</p>
            : <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    {['Ingreso', 'Área', 'Cama', 'Egreso', 'Estado'].map(h => <th key={h} className="table-header">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {paciente.ingresos.map(i => (
                    <tr key={i.id}>
                      <td className="table-cell text-xs">{new Date(i.fechaIngreso).toLocaleDateString('es-GT')}</td>
                      <td className="table-cell">{i.area?.nombre}</td>
                      <td className="table-cell">{i.cama || '—'}</td>
                      <td className="table-cell text-xs">{i.fechaEgreso ? new Date(i.fechaEgreso).toLocaleDateString('es-GT') : '—'}</td>
                      <td className="table-cell"><EstadoIngresoBadge estado={i.estado} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
        )}

        {tab === 'diagnosticos' && (
          paciente.diagnosticos?.length === 0
            ? <p className="text-sm text-slate-400 text-center py-10">Sin diagnósticos registrados</p>
            : <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    {['Fecha', 'Diagnóstico', 'CIE-10'].map(h => <th key={h} className="table-header">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {paciente.diagnosticos.map(d => (
                    <tr key={d.id}>
                      <td className="table-cell text-xs">{new Date(d.fechaDx).toLocaleDateString('es-GT')}</td>
                      <td className="table-cell">{d.descripcion}</td>
                      <td className="table-cell"><span className="font-mono text-xs text-slate-500">{d.codigoCIE10 || '—'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
        )}
      </div>

      {/* Modal Editar Paciente */}
      <Modal open={editMode} onClose={() => setEditMode(false)} title="Editar Paciente" size="md">
        {validationError && <div className="mb-4"><Alert type="error" message={validationError} /></div>}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Nombres *</label>
              <input 
                className="input" 
                type="text" 
                value={editForm?.nombres || ''}
                onChange={e => setEditForm(prev => ({ ...prev, nombres: e.target.value }))}
                placeholder="Nombres del paciente"
              />
            </div>
            <div>
              <label className="label">Apellidos *</label>
              <input 
                className="input" 
                type="text" 
                value={editForm?.apellidos || ''}
                onChange={e => setEditForm(prev => ({ ...prev, apellidos: e.target.value }))}
                placeholder="Apellidos del paciente"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Tipo de Sangre</label>
              <select 
                className="input" 
                value={editForm?.tipoSangre || ''}
                onChange={e => setEditForm(prev => ({ ...prev, tipoSangre: e.target.value }))}
              >
                <option value="">Desconocido</option>
                <option value="O_POS">O+</option>
                <option value="O_NEG">O-</option>
                <option value="A_POS">A+</option>
                <option value="A_NEG">A-</option>
                <option value="B_POS">B+</option>
                <option value="B_NEG">B-</option>
                <option value="AB_POS">AB+</option>
                <option value="AB_NEG">AB-</option>
              </select>
            </div>
            <div>
              <label className="label">Teléfono</label>
              <input 
                className="input" 
                type="tel" 
                value={editForm?.telefono || ''}
                onChange={e => setEditForm(prev => ({ ...prev, telefono: e.target.value }))}
                placeholder="Teléfono de contacto"
              />
            </div>
          </div>
          <div>
            <label className="label">Correo Electrónico</label>
            <input 
              className="input" 
              type="email" 
              value={editForm?.email || ''}
              onChange={e => setEditForm(prev => ({ ...prev, email: e.target.value }))}
              placeholder="correo@ejemplo.com"
            />
          </div>
          <div>
            <label className="label">Dirección</label>
            <textarea 
              className="input resize-none" 
              rows={3}
              value={editForm?.direccion || ''}
              onChange={e => setEditForm(prev => ({ ...prev, direccion: e.target.value }))}
              placeholder="Dirección de residencia"
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button className="btn-secondary" onClick={() => setEditMode(false)}>Cancelar</button>
          <button className="btn-teal" onClick={handleGuardarEdicion} disabled={saving}>
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </Modal>
    </div>
  )
}

