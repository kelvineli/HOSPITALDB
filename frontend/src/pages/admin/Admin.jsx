import { useEffect, useState } from 'react'
import { Modal, Spinner, Alert, RolBadge } from '../../components/ui/index.jsx'
import api from '../../utils/api.js'

const ROLES = ['ADMIN','MEDICO','ENFERMERO','RECEPCIONISTA']
const FORM_INIT = { username:'', password:'', rol:'MEDICO' }

export default function Admin() {
  const [tab,       setTab]      = useState('usuarios')
  const [usuarios,  setUsuarios] = useState([])
  const [auditoria, setAuditoria]= useState([])
  const [loading,   setLoading]  = useState(true)
  const [modal,     setModal]    = useState(false)
  const [form,      setForm]     = useState(FORM_INIT)
  const [saving,    setSaving]   = useState(false)
  const [alert,     setAlert]    = useState(null)

  const fetchUsuarios = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/admin/usuarios')
      setUsuarios(data)
    } catch {}
    setLoading(false)
  }

  const fetchAuditoria = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/admin/auditoria')
      setAuditoria(data.data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => {
    if (tab === 'usuarios') fetchUsuarios()
    else fetchAuditoria()
  }, [tab])

  const handleSave = async () => {
    if (!form.username || !form.password) {
      setAlert({ type: 'error', msg: 'Usuario y contraseña requeridos.' }); return
    }
    setSaving(true)
    try {
      await api.post('/auth/usuarios', form)
      setModal(false); setForm(FORM_INIT)
      setAlert({ type: 'success', msg: 'Usuario creado correctamente.' })
      fetchUsuarios()
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.error || 'Error al crear usuario.' })
    }
    setSaving(false)
  }

  const toggleEstado = async (id, activo) => {
    try {
      await api.patch(`/admin/usuarios/${id}/estado`, { activo: !activo })
      fetchUsuarios()
    } catch {}
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily:"'Playfair Display',serif" }}>Administración</h2>
          <p className="text-sm text-slate-400">Gestión de usuarios, roles y auditoría</p>
        </div>
      </div>

      {alert && <Alert type={alert.type} message={alert.msg} onClose={() => setAlert(null)} />}

      {/* Tabs */}
      <div className="border-b border-slate-200 flex gap-1">
        {[['usuarios','Usuarios del sistema'],['auditoria','Registro de auditoría']].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors
              ${tab === key ? 'border-teal-500 text-teal-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="card p-0 overflow-y-auto max-h-96">
        {loading ? <Spinner /> : tab === 'usuarios' ? (
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>{['Usuario','Rol','Último acceso','Estado',''].map(h => <th key={h} className="table-header">{h}</th>)}</tr>
            </thead>
            <tbody>
              {usuarios.map(u => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="table-cell font-medium font-mono text-sm">{u.username}</td>
                  <td className="table-cell"><RolBadge rol={u.rol} /></td>
                  <td className="table-cell text-xs text-slate-400">
                    {u.ultimoAcceso ? new Date(u.ultimoAcceso).toLocaleString('es-GT') : 'Nunca'}
                  </td>
                  <td className="table-cell">
                    <span className={`badge ${u.activo ? 'badge-green' : 'badge-red'}`}>{u.activo ? 'Activo' : 'Inactivo'}</span>
                  </td>
                  <td className="table-cell">
                    <button onClick={() => toggleEstado(u.id, u.activo)}
                      className={`text-xs font-medium ${u.activo ? 'text-red-500 hover:text-red-600' : 'text-emerald-600 hover:text-emerald-700'}`}>
                      {u.activo ? 'Desactivar' : 'Activar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>{['Fecha','Usuario','Acción','Tabla','IP','Resultado'].map(h => <th key={h} className="table-header">{h}</th>)}</tr>
            </thead>
            <tbody>
              {auditoria.map(log => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="table-cell text-xs tabular-nums">{new Date(log.creadoEn).toLocaleString('es-GT')}</td>
                  <td className="table-cell font-mono text-xs">{log.usuario?.username}</td>
                  <td className="table-cell"><span className="badge badge-blue">{log.accion}</span></td>
                  <td className="table-cell text-xs text-slate-400">{log.tabla || '—'}</td>
                  <td className="table-cell text-xs font-mono text-slate-400">{log.ipOrigen || '—'}</td>
                  <td className="table-cell">
                    <span className={`badge ${log.exitoso ? 'badge-green' : 'badge-red'}`}>{log.exitoso ? 'OK' : 'Error'}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal nuevo usuario */}
      <Modal open={modal} onClose={() => setModal(false)} title="Crear nuevo usuario" size="sm">
        {alert?.type === 'error' && <div className="mb-4"><Alert type="error" message={alert.msg} /></div>}
        <div className="space-y-4">
          <div>
            <label className="label">Nombre de usuario *</label>
            <input className="input" placeholder="ej: medico5" value={form.username}
              onChange={e => setForm(p => ({ ...p, username: e.target.value }))} />
          </div>
          <div>
            <label className="label">Contraseña *</label>
            <input className="input" type="password" placeholder="Mínimo 8 caracteres" value={form.password}
              onChange={e => setForm(p => ({ ...p, password: e.target.value }))} />
          </div>
          <div>
            <label className="label">Rol *</label>
            <select className="input" value={form.rol} onChange={e => setForm(p => ({ ...p, rol: e.target.value }))}>
              {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button className="btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
          <button className="btn-teal" onClick={handleSave} disabled={saving}>{saving ? 'Creando...' : 'Crear usuario'}</button>
        </div>
      </Modal>
    </div>
  )
}
