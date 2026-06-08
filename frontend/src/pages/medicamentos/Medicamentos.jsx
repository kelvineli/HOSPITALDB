// pages/medicamentos/Medicamentos.jsx
import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import { Modal, Spinner, EmptyState, Alert } from '../../components/ui/index.jsx'
import CampoFormulario from '../../components/ui/CampoFormulario.jsx'
import { useFormValidacion } from '../../hooks/useFormValidacion.js'
import api from '../../utils/api.js'

// ── Reglas de validación ──────────────────────
const reglasCrear = {
  nombre:         v => !v?.trim()               ? 'El nombre comercial es requerido.'        : v.trim().length < 2 ? 'Mínimo 2 caracteres.' : null,
  nombreGenerico: v => !v?.trim()               ? 'El nombre genérico es requerido.'         : null,
  presentacion:   v => !v?.trim()               ? 'La presentación es requerida.'            : null,
  concentracion:  v => !v?.trim()               ? 'La concentración es requerida.'           : null,
  stockActual:    v => (v === '' || v === null || v === undefined) ? 'El stock inicial es requerido.'
                     : isNaN(Number(v)) || Number(v) < 0          ? 'Debe ser un número mayor o igual a 0.' : null,
  stockMinimo:    v => (v === '' || v === null || v === undefined) ? 'El stock mínimo es requerido.'
                     : isNaN(Number(v)) || Number(v) < 1          ? 'Debe ser al menos 1.' : null,
  precioUnitario: v => (v === '' || v === null || v === undefined) ? 'El precio es requerido.'
                     : isNaN(Number(v)) || Number(v) <= 0         ? 'Debe ser mayor a 0.' : null,
}

const reglasEditar = {
  stockActual:    v => (v === '' || v === null || v === undefined) ? 'El stock es requerido.'
                     : isNaN(Number(v)) || Number(v) < 0          ? 'Debe ser mayor o igual a 0.' : null,
  stockMinimo:    v => (v === '' || v === null || v === undefined) ? 'El stock mínimo es requerido.'
                     : isNaN(Number(v)) || Number(v) < 1          ? 'Debe ser al menos 1.' : null,
  precioUnitario: v => (v === '' || v === null || v === undefined) ? 'El precio es requerido.'
                     : isNaN(Number(v)) || Number(v) <= 0         ? 'Debe ser mayor a 0.' : null,
}

const FORM_CREAR_INIT = {
  nombre: '', nombreGenerico: '', presentacion: '', concentracion: '',
  stockActual: '', stockMinimo: '', precioUnitario: '',
}

const PRESENTACIONES = ['Tabletas', 'Cápsulas', 'Jarabe', 'Suspensión', 'Inyectable', 'Inhalador', 'Crema', 'Gotas', 'Supositorio', 'Parche']

export function Medicamentos() {
  const { tieneRol } = useAuth()
  const [data,    setData]    = useState([])
  const [loading, setLoading] = useState(true)
  const [buscar,  setBuscar]  = useState('')
  const [modal,       setModal]       = useState(false)
  const [modalEdit,   setModalEdit]   = useState(false)
  const [medEdit,     setMedEdit]     = useState(null)
  const [formCrear,   setFormCrear]   = useState(FORM_CREAR_INIT)
  const [formEditar,  setFormEditar]  = useState({ stockActual: '', stockMinimo: '', precioUnitario: '' })
  const [saving,      setSaving]      = useState(false)
  const [savingEdit,  setSavingEdit]  = useState(false)
  const [alert,       setAlert]       = useState(null)

  const vCrear  = useFormValidacion(reglasCrear)
  const vEditar = useFormValidacion(reglasEditar)

  const fetchMeds = useCallback(async () => {
    setLoading(true)
    try {
      const { data: d } = await api.get('/medicamentos', { params: { buscar: buscar || undefined } })
      setData(d)
    } catch {}
    setLoading(false)
  }, [buscar])

  useEffect(() => { fetchMeds() }, [fetchMeds])

  // ── Crear ──────────────────────────────────
  const abrirCrear = () => {
    setFormCrear(FORM_CREAR_INIT)
    vCrear.resetValidacion()
    setAlert(null)
    setModal(true)
  }

  const handleSave = async () => {
    if (!vCrear.validarTodo(formCrear)) {
      setAlert({ type: 'error', msg: 'Corrige los errores antes de continuar.' })
      return
    }
    setSaving(true); setAlert(null)
    try {
      await api.post('/medicamentos', {
        ...formCrear,
        stockActual:    Number(formCrear.stockActual),
        stockMinimo:    Number(formCrear.stockMinimo),
        precioUnitario: Number(formCrear.precioUnitario),
      })
      setModal(false)
      setAlert({ type: 'success', msg: 'Medicamento registrado correctamente.' })
      fetchMeds()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'Error al guardar.' })
    }
    setSaving(false)
  }

  // ── Editar ─────────────────────────────────
  const abrirEditar = (med) => {
    setMedEdit(med)
    setFormEditar({
      stockActual:    med.stockActual.toString(),
      stockMinimo:    med.stockMinimo.toString(),
      precioUnitario: Number(med.precioUnitario).toString(),
    })
    vEditar.resetValidacion()
    setAlert(null)
    setModalEdit(true)
  }

  const handleSaveEdit = async () => {
    if (!vEditar.validarTodo(formEditar)) {
      setAlert({ type: 'error', msg: 'Corrige los errores antes de continuar.' })
      return
    }
    setSavingEdit(true); setAlert(null)
    try {
      await api.put(`/medicamentos/${medEdit.id}`, {
        stockActual:    Number(formEditar.stockActual),
        stockMinimo:    Number(formEditar.stockMinimo),
        precioUnitario: Number(formEditar.precioUnitario),
      })
      setAlert({ type: 'success', msg: 'Medicamento actualizado.' })
      setModalEdit(false)
      fetchMeds()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'Error al actualizar.' })
    }
    setSavingEdit(false)
  }

  // Helpers de cambio
  const changeCrear  = (n, v) => { setFormCrear(p => ({ ...p, [n]: v }));  vCrear.onChange(n, v)  }
  const blurCrear    = (n, v) => vCrear.onBlur(n, v)
  const changeEditar = (n, v) => { setFormEditar(p => ({ ...p, [n]: v })); vEditar.onChange(n, v) }
  const blurEditar   = (n, v) => vEditar.onBlur(n, v)

  return (
    <div className="space-y-4">
      {/* Cabecera */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily:"'Playfair Display',serif" }}>
            Medicamentos
          </h2>
          <p className="text-sm text-slate-400">{data.length} medicamentos activos</p>
        </div>
        {tieneRol('ADMIN') && (
          <button className="btn-primary" onClick={abrirCrear}>+ Nuevo medicamento</button>
        )}
      </div>

      {alert && <Alert type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />}

      {/* Buscador */}
      <div className="card p-3">
        <input className="input" placeholder="Buscar medicamento..." value={buscar}
          onChange={e => setBuscar(e.target.value)} />
      </div>

      {/* Tabla */}
      <div className="card p-0 overflow-hidden">
        {loading ? <Spinner /> : data.length === 0 ? (
          <EmptyState icon="💊" title="Sin medicamentos" description="No se encontraron medicamentos." />
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                {['Nombre', 'Genérico', 'Presentación', 'Stock', 'Precio', 'Estado', ''].map(h =>
                  <th key={h} className="table-header">{h}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {data.map(m => {
                const bajo = m.stockActual <= m.stockMinimo
                return (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="table-cell font-medium">{m.nombre}</td>
                    <td className="table-cell text-slate-500 text-xs">{m.nombreGenerico}</td>
                    <td className="table-cell">{m.presentacion} · {m.concentracion}</td>
                    <td className="table-cell">
                      <span className={`font-semibold ${bajo ? 'text-red-500' : 'text-emerald-600'}`}>
                        {m.stockActual}
                      </span>
                      <span className="text-slate-300 text-xs"> / mín {m.stockMinimo}</span>
                    </td>
                    <td className="table-cell tabular-nums">Q {Number(m.precioUnitario).toFixed(2)}</td>
                    <td className="table-cell">
                      {bajo
                        ? <span className="badge badge-red">Stock bajo</span>
                        : <span className="badge badge-green">Disponible</span>}
                    </td>
                    <td className="table-cell">
                      {tieneRol('ADMIN') && (
                        <button onClick={() => abrirEditar(m)}
                          className="text-teal-600 hover:text-teal-700 text-xs font-medium">
                          Editar
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Modal Crear ── */}
      <Modal open={modal} onClose={() => setModal(false)} title="Nuevo medicamento" size="md">
        {alert?.type === 'error' && <div className="mb-4"><Alert type="error" message={alert.msg} /></div>}

        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <CampoFormulario label="Nombre comercial" name="nombre" value={formCrear.nombre} required
              placeholder="Losartán 50mg"
              error={vCrear.errores.nombre} onChange={changeCrear} onBlur={blurCrear} />
          </div>
          <div className="col-span-2">
            <CampoFormulario label="Nombre genérico" name="nombreGenerico" value={formCrear.nombreGenerico} required
              placeholder="Losartán potásico"
              error={vCrear.errores.nombreGenerico} onChange={changeCrear} onBlur={blurCrear} />
          </div>

          <CampoFormulario label="Presentación" name="presentacion" value={formCrear.presentacion} required
            as="select" error={vCrear.errores.presentacion} onChange={changeCrear} onBlur={blurCrear}>
            <option value="">— Seleccionar —</option>
            {PRESENTACIONES.map(p => <option key={p} value={p}>{p}</option>)}
          </CampoFormulario>

          <CampoFormulario label="Concentración" name="concentracion" value={formCrear.concentracion} required
            placeholder="50mg"
            error={vCrear.errores.concentracion} onChange={changeCrear} onBlur={blurCrear} />

          <CampoFormulario label="Stock inicial" name="stockActual" value={formCrear.stockActual} required
            type="number" placeholder="0"
            hint="Unidades disponibles al registrar"
            error={vCrear.errores.stockActual} onChange={changeCrear} onBlur={blurCrear} />

          <CampoFormulario label="Stock mínimo" name="stockMinimo" value={formCrear.stockMinimo} required
            type="number" placeholder="10"
            hint="Alerta de stock bajo si cae hasta aquí"
            error={vCrear.errores.stockMinimo} onChange={changeCrear} onBlur={blurCrear} />

          <div className="col-span-2">
            <CampoFormulario label="Precio unitario (Q)" name="precioUnitario" value={formCrear.precioUnitario} required
              type="number" placeholder="0.00"
              error={vCrear.errores.precioUnitario} onChange={changeCrear} onBlur={blurCrear} />
          </div>
        </div>

        <p className="text-xs text-slate-400 mt-3"><span className="text-red-400">*</span> Campos requeridos</p>

        <div className="flex justify-end gap-3 mt-4">
          <button className="btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
          <button className="btn-teal" onClick={handleSave} disabled={saving}>
            {saving ? 'Registrando...' : 'Registrar medicamento'}
          </button>
        </div>
      </Modal>

      {/* ── Modal Editar ── */}
      <Modal open={modalEdit} onClose={() => setModalEdit(false)}
        title={medEdit ? `Editar: ${medEdit.nombre}` : ''} size="sm">
        {alert?.type === 'error' && <div className="mb-4"><Alert type="error" message={alert.msg} /></div>}

        {/* Info del medicamento (solo lectura) */}
        {medEdit && (
          <div className="mb-4 p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs text-slate-500 space-y-1">
            <p><span className="font-medium text-slate-700">Genérico:</span> {medEdit.nombreGenerico}</p>
            <p><span className="font-medium text-slate-700">Presentación:</span> {medEdit.presentacion} · {medEdit.concentracion}</p>
          </div>
        )}

        <div className="space-y-4">
          <CampoFormulario label="Stock actual" name="stockActual" value={formEditar.stockActual} required
            type="number" placeholder="0"
            hint={`Stock mínimo configurado: ${medEdit?.stockMinimo}`}
            error={vEditar.errores.stockActual} onChange={changeEditar} onBlur={blurEditar} />

          <CampoFormulario label="Stock mínimo" name="stockMinimo" value={formEditar.stockMinimo} required
            type="number" placeholder="10"
            hint="Se mostrará alerta cuando el stock llegue a este valor"
            error={vEditar.errores.stockMinimo} onChange={changeEditar} onBlur={blurEditar} />

          <CampoFormulario label="Precio unitario (Q)" name="precioUnitario" value={formEditar.precioUnitario} required
            type="number" placeholder="0.00"
            error={vEditar.errores.precioUnitario} onChange={changeEditar} onBlur={blurEditar} />
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button className="btn-secondary" onClick={() => setModalEdit(false)}>Cancelar</button>
          <button className="btn-teal" onClick={handleSaveEdit} disabled={savingEdit}>
            {savingEdit ? 'Guardando...' : 'Actualizar'}
          </button>
        </div>
      </Modal>
    </div>
  )
}

export default Medicamentos