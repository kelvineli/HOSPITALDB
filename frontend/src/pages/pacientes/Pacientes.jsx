// ─────────────────────────────────────────────
// Pacientes — con validación en tiempo real
// ─────────────────────────────────────────────
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { Modal, Spinner, EmptyState, Table, Pagination, Alert } from '../../components/ui/index.jsx'
import CampoFormulario from '../../components/ui/CampoFormulario.jsx'
import { useFormValidacion, reglas } from '../../hooks/useFormValidacion.js'
import api from '../../utils/api.js'

const SANGRE_OPTS = ['A_POS','A_NEG','B_POS','B_NEG','AB_POS','AB_NEG','O_POS','O_NEG']
const SANGRE_LABEL = { A_POS:'A+', A_NEG:'A-', B_POS:'B+', B_NEG:'B-', AB_POS:'AB+', AB_NEG:'AB-', O_POS:'O+', O_NEG:'O-' }

const FORM_INIT = {
  dpi: '', nombres: '', apellidos: '', fechaNacimiento: '',
  tipoSangre: '', telefono: '', email: '', direccion: '',
}

// Reglas que aplican a este formulario
const REGLAS_PACIENTE = {
  dpi:             reglas.dpi,
  nombres:         reglas.nombres,
  apellidos:       reglas.apellidos,
  fechaNacimiento: reglas.fechaNacimiento,
  telefono:        reglas.telefono,
  email:           reglas.email,
}

const LIMIT = 20

export default function Pacientes() {
  const { tieneRol } = useAuth()
  const navigate = useNavigate()

  const [data,    setData]    = useState([])
  const [total,   setTotal]   = useState(0)
  const [page,    setPage]    = useState(1)
  const [buscar,  setBuscar]  = useState('')
  const [loading, setLoading] = useState(true)
  const [modal,   setModal]   = useState(false)
  const [form,    setForm]    = useState(FORM_INIT)
  const [saving,  setSaving]  = useState(false)
  const [alert,   setAlert]   = useState(null)

  // Hook de validación
  const { errores, onBlur, onChange: onChangeValidar, validarTodo, resetValidacion } = useFormValidacion(REGLAS_PACIENTE)

  const fetchPacientes = useCallback(async () => {
    setLoading(true)
    try {
      const { data: res } = await api.get('/pacientes', {
        params: { page, limit: LIMIT, buscar: buscar || undefined },
      })
      setData(res.data)
      setTotal(res.total)
    } catch {
      setAlert({ type: 'error', msg: 'Error al cargar pacientes.' })
    }
    setLoading(false)
  }, [page, buscar])

  useEffect(() => { fetchPacientes() }, [fetchPacientes])

  // Debounce búsqueda
  useEffect(() => {
    const t = setTimeout(() => setPage(1), 400)
    return () => clearTimeout(t)
  }, [buscar])

  // Actualizar campo del formulario y disparar validación en tiempo real
  const handleChange = (nombre, valor) => {
    setForm(p => ({ ...p, [nombre]: valor }))
    onChangeValidar(nombre, valor)
  }

  const handleBlur = (nombre, valor) => {
    onBlur(nombre, valor)
  }

  const abrirModal = () => {
    setForm(FORM_INIT)
    resetValidacion()
    setAlert(null)
    setModal(true)
  }

  const handleSave = async () => {
    // Validación completa en el front antes de enviar al backend
    const esValido = validarTodo(form)
    if (!esValido) {
      setAlert({ type: 'error', msg: 'Corrige los errores marcados antes de continuar.' })
      return
    }

    setSaving(true)
    setAlert(null)
    try {
      await api.post('/pacientes', form)
      setModal(false)
      setForm(FORM_INIT)
      resetValidacion()
      setAlert({ type: 'success', msg: 'Paciente registrado correctamente.' })
      fetchPacientes()
    } catch (err) {
      const data = err.response?.data
      if (data?.detalles?.length) {
        // El backend devuelve un array de errores — mostrarlos todos
        setAlert({ type: 'error', msg: data.detalles.join(' · ') })
      } else {
        setAlert({ type: 'error', msg: data?.error || 'Error al guardar paciente.' })
      }
    }
    setSaving(false)
  }

  const columns = [
    {
      key: 'nombres', label: 'Nombre',
      render: (_, row) => (
        <span className="font-medium text-slate-800">{row.nombres} {row.apellidos}</span>
      ),
    },
    {
      key: 'email', label: 'Correo',
      render: v => v || <span className="text-slate-300">—</span>,
    },
    {
      key: 'telefono', label: 'Teléfono',
      render: v => v || <span className="text-slate-300">—</span>,
    },
    {
      key: 'tipoSangre', label: 'Sangre',
      render: v => v
        ? <span className="badge badge-red">{SANGRE_LABEL[v]}</span>
        : <span className="text-slate-300">—</span>,
    },
    {
      key: 'fechaNacimiento', label: 'Nacimiento',
      render: v => v ? new Date(v).toLocaleDateString('es-GT') : '—',
    },
    {
      key: 'id', label: '',
      render: (_, row) => (
        <button
          onClick={e => { e.stopPropagation(); navigate(`/pacientes/${row.id}`) }}
          className="text-teal-600 hover:text-teal-700 text-xs font-medium"
        >
          Ver →
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      {/* Cabecera */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily: "'Playfair Display',serif" }}>
            Pacientes
          </h2>
          <p className="text-sm text-slate-400">{total} registros activos</p>
        </div>
        {tieneRol('ADMIN', 'MEDICO', 'RECEPCIONISTA') && (
          <button className="btn-primary" onClick={abrirModal}>
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" d="M12 5v14M5 12h14" />
            </svg>
            Nuevo paciente
          </button>
        )}
      </div>

      {alert && (
        <Alert type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />
      )}

      {/* Buscador */}
      <div className="card p-3">
        <input
          className="input"
          placeholder="Buscar por nombre, apellido o correo..."
          value={buscar}
          onChange={e => setBuscar(e.target.value)}
        />
      </div>

      {/* Tabla */}
      <div className="card p-0 overflow-y-auto max-h-96">
        {loading ? (
          <Spinner />
        ) : data.length === 0 ? (
          <EmptyState icon="👤" title="Sin pacientes" description="No se encontraron pacientes con ese criterio." />
        ) : (
          <>
            <Table columns={columns} data={data} onRowClick={row => navigate(`/pacientes/${row.id}`)} />
            <Pagination page={page} total={total} limit={LIMIT} onPage={setPage} />
          </>
        )}
      </div>

      {/* ── Modal registrar paciente ── */}
      <Modal open={modal} onClose={() => setModal(false)} title="Registrar nuevo paciente" size="lg">
        {alert?.type === 'error' && (
          <div className="mb-4">
            <Alert type="error" message={alert.msg} />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* DPI */}
          <CampoFormulario
            label="DPI" name="dpi" value={form.dpi} required
            placeholder="1234567890123"
            hint="13 dígitos sin espacios ni guiones"
            error={errores.dpi}
            onChange={handleChange}
            onBlur={handleBlur}
          />

          {/* Tipo de sangre */}
          <CampoFormulario
            label="Tipo de sangre" name="tipoSangre" value={form.tipoSangre}
            as="select"
            error={errores.tipoSangre}
            onChange={handleChange}
            onBlur={handleBlur}
          >
            <option value="">— Sin especificar —</option>
            {SANGRE_OPTS.map(s => (
              <option key={s} value={s}>{SANGRE_LABEL[s]}</option>
            ))}
          </CampoFormulario>

          {/* Nombres */}
          <CampoFormulario
            label="Nombres" name="nombres" value={form.nombres} required
            placeholder="María Elena"
            error={errores.nombres}
            onChange={handleChange}
            onBlur={handleBlur}
          />

          {/* Apellidos */}
          <CampoFormulario
            label="Apellidos" name="apellidos" value={form.apellidos} required
            placeholder="García López"
            error={errores.apellidos}
            onChange={handleChange}
            onBlur={handleBlur}
          />

          {/* Fecha de nacimiento */}
          <CampoFormulario
            label="Fecha de nacimiento" name="fechaNacimiento" value={form.fechaNacimiento}
            type="date" required
            error={errores.fechaNacimiento}
            onChange={handleChange}
            onBlur={handleBlur}
          />

          {/* Teléfono */}
          <CampoFormulario
            label="Teléfono" name="telefono" value={form.telefono}
            placeholder="55551234"
            hint="8 dígitos (opcional)"
            error={errores.telefono}
            onChange={handleChange}
            onBlur={handleBlur}
          />

          {/* Email */}
          <div className="sm:col-span-2">
            <CampoFormulario
              label="Correo electrónico" name="email" value={form.email}
              type="email" placeholder="paciente@email.com"
              hint="Opcional"
              error={errores.email}
              onChange={handleChange}
              onBlur={handleBlur}
            />
          </div>

          {/* Dirección */}
          <div className="sm:col-span-2">
            <CampoFormulario
              label="Dirección" name="direccion" value={form.direccion}
              placeholder="Calle, zona, ciudad"
              hint="Opcional"
              onChange={(n, v) => setForm(p => ({ ...p, [n]: v }))}
              onBlur={() => {}}
            />
          </div>
        </div>

        {/* Indicador de campos requeridos */}
        <p className="text-xs text-slate-400 mt-3">
          <span className="text-red-400">*</span> Campos requeridos
        </p>

        <div className="flex justify-end gap-3 mt-4">
          <button className="btn-secondary" onClick={() => setModal(false)}>
            Cancelar
          </button>
          <button className="btn-teal" onClick={handleSave} disabled={saving}>
            {saving ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
                Guardando...
              </span>
            ) : 'Registrar paciente'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
