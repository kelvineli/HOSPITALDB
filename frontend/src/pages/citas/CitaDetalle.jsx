import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { Spinner, Alert, Modal } from '../../components/ui/index.jsx'
import api from '../../utils/api.js'

const FORM_DX = { descripcion: '', codigoCIE10: '' }
const FORM_PRESC = { medicamentoId: '', dosis: '', frecuencia: '', duracionDias: '', cantidad: '', instrucciones: '' }

export default function CitaDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { tieneRol } = useAuth()
  const [cita, setCita] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Modal diagnóstico
  const [modalDx, setModalDx] = useState(false)
  const [formDx, setFormDx] = useState(FORM_DX)
  const [savingDx, setSavingDx] = useState(false)

  // Modal prescripción
  const [modalPresc, setModalPresc] = useState(false)
  const [formPresc, setFormPresc] = useState(FORM_PRESC)
  const [savingPresc, setSavingPresc] = useState(false)
  const [medicamentos, setMedicamentos] = useState([])

  // Alertas
  const [alert, setAlert] = useState(null)

  const handleCompletar = async () => {
    try {
      await api.patch(`/citas/${id}/estado`, { estado: 'COMPLETADA' })
      setAlert({ type: 'success', msg: 'Cita marcada como completada.' })
      fetchCita()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'Error al completar cita.' })
    }
  }

  const handleCancelar = async () => {
    if (!confirm('¿Cancelar esta cita?')) return
    try {
      await api.patch(`/citas/${id}/cancelar`)
      setAlert({ type: 'success', msg: 'Cita cancelada.' })
      fetchCita()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'Error al cancelar cita.' })
    }
  }

  const frecuencias = ['Cada 6 horas', 'Cada 8 horas', 'Cada 12 horas', 'Una vez al día', 'Según necesidad']

  const fetchCita = async () => {
    setLoading(true)
    try {
      const { data } = await api.get(`/citas/${id}`)
      setCita(data)
    } catch (err) {
      setError('Cita no encontrada.')
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchCita()
    // Cargar medicamentos para prescripciones
    api.get('/medicamentos').then(r => setMedicamentos(r.data)).catch(() => {})
  }, [id])

  const handleCrearDiagnostico = async () => {
    if (!formDx.descripcion) {
      setAlert({ type: 'error', msg: 'La descripción es requerida.' })
      return
    }
    setSavingDx(true)
    try {
      await api.post('/diagnosticos', {
        pacienteId: cita.pacienteId,
        citaId: cita.id,
        descripcion: formDx.descripcion,
        codigoCIE10: formDx.codigoCIE10 || null,
      })
      setAlert({ type: 'success', msg: 'Diagnóstico registrado.' })
      setModalDx(false)
      setFormDx(FORM_DX)
      fetchCita()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'Error al guardar diagnóstico.' })
    }
    setSavingDx(false)
  }

  const handleCrearPrescripcion = async () => {
    if (!formPresc.medicamentoId || !formPresc.dosis || !formPresc.frecuencia || !formPresc.duracionDias || !formPresc.cantidad) {
      setAlert({ type: 'error', msg: 'Completa los campos requeridos.' })
      return
    }
    if (!cita.diagnostico?.id) {
      setAlert({ type: 'error', msg: 'Primero debes crear un diagnóstico.' })
      return
    }
    
    // Validar stock disponible
    const medSelected = medicamentos.find(m => m.id === parseInt(formPresc.medicamentoId))
    if (medSelected && medSelected.stockActual < parseInt(formPresc.cantidad)) {
      setAlert({ type: 'error', msg: `Stock insuficiente. Disponible: ${medSelected.stockActual}, solicitado: ${formPresc.cantidad}` })
      return
    }
    
    setSavingPresc(true)
    try {
      await api.post('/prescripciones', {
        diagnosticoId: cita.diagnostico.id,
        medicoId: cita.medicoId,
        medicamentoId: parseInt(formPresc.medicamentoId),
        dosis: formPresc.dosis,
        frecuencia: formPresc.frecuencia,
        duracionDias: parseInt(formPresc.duracionDias),
        cantidad: parseInt(formPresc.cantidad),
        instrucciones: formPresc.instrucciones || null,
      })
      setAlert({ type: 'success', msg: 'Prescripción registrada y stock actualizado.' })
      setModalPresc(false)
      setFormPresc(FORM_PRESC)
      fetchCita()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'Error al guardar prescripción.' })
    }
    setSavingPresc(false)
  }

  if (loading) return <Spinner />
  if (error) return <Alert type="error" message={error} />
  if (!cita) return <Alert type="error" message="Cita no encontrada." />

  const edad = Math.floor((Date.now() - new Date(cita.paciente.fechaNacimiento)) / (365.25 * 24 * 3600 * 1000))

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Volver */}
      <button onClick={() => navigate('/citas')} className="flex items-center gap-1 text-sm text-slate-400 hover:text-teal-600 transition-colors">
        ← Volver a Citas
      </button>

      {alert && <Alert type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />}

      {/* Header Cita */}
      <div className="card">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily: "'Playfair Display', serif" }}>
              Cita Médica
            </h2>
            <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
              <div>
                <p className="text-slate-400 text-xs font-semibold">PACIENTE</p>
                <p className="font-medium text-slate-800">{cita.paciente.nombres} {cita.paciente.apellidos}</p>
                <p className="text-xs text-slate-500 mt-1">{edad} años</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs font-semibold">MÉDICO</p>
                <p className="font-medium text-slate-800">{cita.medico.nombres} {cita.medico.apellidos}</p>
                <p className="text-xs text-slate-500 mt-1">{cita.medico.especialidad}</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs font-semibold">FECHA Y HORA</p>
                <p className="font-medium text-slate-800">{new Date(cita.fechaHora).toLocaleDateString('es-GT')}</p>
                <p className="text-xs text-slate-500 mt-1">{new Date(cita.fechaHora).toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit' })}</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs font-semibold">ESTADO</p>
                <div className="mt-1">
                  <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${
                    cita.estado === 'PROGRAMADA' ? 'bg-blue-100 text-blue-700' :
                    cita.estado === 'COMPLETADA' ? 'bg-emerald-100 text-emerald-700' :
                    cita.estado === 'CANCELADA' ? 'bg-red-100 text-red-700' :
                    'bg-amber-100 text-amber-700'
                  }`}>
                    {cita.estado}
                  </span>
                </div>
              </div>
            </div>
            {cita.motivo && (
              <div className="mt-4">
                <p className="text-slate-400 text-xs font-semibold">MOTIVO DE CONSULTA</p>
                <p className="text-slate-700 text-sm">{cita.motivo}</p>
              </div>
            )}
          </div>
          {cita.estado === 'PROGRAMADA' && tieneRol('ADMIN', 'MEDICO', 'RECEPCIONISTA') && (
            <div className="flex flex-col gap-2">
              {tieneRol('ADMIN', 'MEDICO') && (
                <button onClick={handleCompletar} className="btn-primary text-xs">
                  ✓ Completar
                </button>
              )}
              <button onClick={handleCancelar} className="btn-danger text-xs">
                Cancelar
              </button>
            </div>
          )}
        </div>
      </div>

      {/* DIAGNÓSTICO */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-800">Diagnóstico</h3>
          {tieneRol('ADMIN', 'MEDICO') && !cita.diagnostico && cita.estado === 'COMPLETADA' && (
            <button onClick={() => setModalDx(true)} className="btn-primary text-xs">
              + Crear diagnóstico
            </button>
          )}
        </div>

        {!cita.diagnostico ? (
          <p className="text-slate-400 text-sm py-8 text-center">Sin diagnóstico registrado</p>
        ) : (
          <div className="space-y-3">
            <div>
              <p className="text-slate-400 text-xs font-semibold">DESCRIPCIÓN</p>
              <p className="text-slate-700 text-sm mt-1">{cita.diagnostico.descripcion}</p>
            </div>
            {cita.diagnostico.codigoCIE10 && (
              <div>
                <p className="text-slate-400 text-xs font-semibold">CÓDIGO CIE-10</p>
                <p className="font-mono text-sm mt-1">{cita.diagnostico.codigoCIE10}</p>
              </div>
            )}
            <div>
              <p className="text-slate-400 text-xs font-semibold">FECHA</p>
              <p className="text-sm mt-1">{new Date(cita.diagnostico.fechaDx).toLocaleDateString('es-GT')}</p>
            </div>
          </div>
        )}
      </div>

      {/* PRESCRIPCIONES */}
      {cita.diagnostico && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-800">Prescripciones ({cita.diagnostico.prescripciones?.length ?? 0})</h3>
            {tieneRol('ADMIN', 'MEDICO') && (
              <button onClick={() => setModalPresc(true)} className="btn-primary text-xs">
                + Agregar prescripción
              </button>
            )}
          </div>

          {!cita.diagnostico.prescripciones || cita.diagnostico.prescripciones.length === 0 ? (
            <p className="text-slate-400 text-sm py-8 text-center">Sin prescripciones registradas</p>
          ) : (
            <div className="space-y-3">
              {cita.diagnostico.prescripciones.map(p => (
                <div key={p.id} className="border border-slate-200 rounded-lg p-4 bg-slate-50">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <p className="font-semibold text-slate-800">{p.medicamento.nombre}</p>
                      <p className="text-xs text-slate-500 mt-1">{p.medicamento.presentacion} · {p.medicamento.concentracion}</p>
                      <div className="grid grid-cols-3 gap-3 mt-3 text-sm">
                        <div>
                          <span className="text-slate-400 text-xs">Dosis</span>
                          <p className="font-medium">{p.dosis}</p>
                        </div>
                        <div>
                          <span className="text-slate-400 text-xs">Frecuencia</span>
                          <p className="font-medium">{p.frecuencia}</p>
                        </div>
                        <div>
                          <span className="text-slate-400 text-xs">Duración</span>
                          <p className="font-medium">{p.duracionDias} días</p>
                        </div>
                      </div>
                      {p.instrucciones && (
                        <div className="mt-3 pt-3 border-t border-slate-200">
                          <p className="text-xs text-slate-600"><strong>Instrucciones:</strong> {p.instrucciones}</p>
                        </div>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 text-right">
                      {p.medico && (
                        <p>{p.medico.nombres} {p.medico.apellidos}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: Crear Diagnóstico */}
      <Modal open={modalDx} onClose={() => setModalDx(false)} title="Registrar diagnóstico" size="md">
        <div className="space-y-4">
          <div>
            <label className="label">Descripción del diagnóstico *</label>
            <textarea className="input resize-none" rows={4} placeholder="Describe el diagnóstico clínico..."
              value={formDx.descripcion} onChange={e => setFormDx(p => ({ ...p, descripcion: e.target.value }))} />
          </div>
          <div>
            <label className="label">Código CIE-10</label>
            <input className="input" placeholder="Ej: I10, E11, K21.9..." 
              value={formDx.codigoCIE10} onChange={e => setFormDx(p => ({ ...p, codigoCIE10: e.target.value }))} />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button className="btn-secondary" onClick={() => setModalDx(false)}>Cancelar</button>
          <button className="btn-teal" onClick={handleCrearDiagnostico} disabled={savingDx}>
            {savingDx ? 'Registrando...' : 'Registrar diagnóstico'}
          </button>
        </div>
      </Modal>

      {/* MODAL: Crear Prescripción */}
      <Modal open={modalPresc} onClose={() => setModalPresc(false)} title="Agregar prescripción" size="md">
        <div className="space-y-4">
          <div>
            <label className="label">Medicamento *</label>
            <select className="input" value={formPresc.medicamentoId}
              onChange={e => setFormPresc(p => ({ ...p, medicamentoId: e.target.value }))}>
              <option value="">Seleccionar medicamento...</option>
              {medicamentos.filter(m => m.activo).map(m => (
                <option key={m.id} value={m.id}>
                  {m.nombre} — {m.concentracion} (Stock: {m.stockActual})
                </option>
              ))}
            </select>
            {formPresc.medicamentoId && (
              <p className="text-xs text-slate-500 mt-1">
                Stock disponible: <span className="font-semibold">{medicamentos.find(m => m.id === parseInt(formPresc.medicamentoId))?.stockActual || 0}</span> unidades
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Dosis *</label>
              <input className="input" placeholder="Ej: 1 tableta" value={formPresc.dosis}
                onChange={e => setFormPresc(p => ({ ...p, dosis: e.target.value }))} />
            </div>
            <div>
              <label className="label">Frecuencia *</label>
              <select className="input" value={formPresc.frecuencia}
                onChange={e => setFormPresc(p => ({ ...p, frecuencia: e.target.value }))}>
                <option value="">Seleccionar...</option>
                {frecuencias.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Duración (días) *</label>
              <input className="input" type="number" min={1} value={formPresc.duracionDias}
                onChange={e => setFormPresc(p => ({ ...p, duracionDias: e.target.value }))} />
            </div>
            <div>
              <label className="label">Cantidad a dispensar *</label>
              <input className="input" type="number" min={1} placeholder="Unidades" value={formPresc.cantidad}
                onChange={e => setFormPresc(p => ({ ...p, cantidad: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="label">Instrucciones adicionales</label>
            <textarea className="input resize-none" rows={2} placeholder="Ej: tomar con las comidas..."
              value={formPresc.instrucciones} onChange={e => setFormPresc(p => ({ ...p, instrucciones: e.target.value }))} />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button className="btn-secondary" onClick={() => setModalPresc(false)}>Cancelar</button>
          <button className="btn-teal" onClick={handleCrearPrescripcion} disabled={savingPresc}>
            {savingPresc ? 'Registrando...' : 'Agregar prescripción'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
