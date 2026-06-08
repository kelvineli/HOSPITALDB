import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import api from '../../utils/api.js'

export default function Login() {
  const [form, setForm]       = useState({ username: '', password: '' })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const { login }  = useAuth()
  const navigate   = useNavigate()

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login', form)
      login(data.token, data.usuario)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.error || 'Error al iniciar sesión.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex" style={{ fontFamily: "'DM Sans', sans-serif" }}>

      {/* Panel izquierdo — decorativo */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden"
           style={{ background: 'linear-gradient(135deg, #0a1628 0%, #0f2044 50%, #0d9488 100%)' }}>
        {/* Patrón geométrico */}
        <div className="absolute inset-0 opacity-10"
             style={{ backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 40px, rgba(255,255,255,.05) 40px, rgba(255,255,255,.05) 41px)' }} />
        {/* Círculos decorativos */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full opacity-20"
             style={{ background: 'radial-gradient(circle, #2dd4bf, transparent)' }} />
        <div className="absolute -bottom-32 -right-16 w-80 h-80 rounded-full opacity-15"
             style={{ background: 'radial-gradient(circle, #2dd4bf, transparent)' }} />

        <div className="relative z-10 flex flex-col justify-center px-16 text-white">
          {/* Logo / Icono */}
          <div className="mb-8">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6"
                 style={{ background: 'rgba(45,212,191,.2)', border: '1px solid rgba(45,212,191,.4)' }}>
              <svg viewBox="0 0 24 24" fill="none" className="w-8 h-8 text-teal-400" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                <rect x="3" y="3" width="18" height="18" rx="3" strokeLinecap="round" />
              </svg>
            </div>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '2.5rem', fontWeight: 700, lineHeight: 1.1 }}>
              Hospital<span style={{ color: '#2dd4bf' }}>DB</span>
            </h1>
            <p className="mt-3 text-blue-200 text-lg leading-relaxed" style={{ maxWidth: 320 }}>
              Sistema Integrado de Gestión Hospitalaria
            </p>
          </div>

          <div className="mt-12 pt-8 border-t border-white/10 text-blue-300 text-xs">
            Universidad Panamericana de Guatemala · Base de Datos II · 2026
          </div>
        </div>
      </div>

      {/* Panel derecho — formulario */}
      <div className="flex-1 flex items-center justify-center px-8 bg-slate-50">
        <div className="w-full max-w-md animate-fade-in">

          {/* Header móvil */}
          <div className="lg:hidden text-center mb-10">
            <h1 className="text-3xl font-bold text-navy-900" style={{ fontFamily: "'Playfair Display', serif" }}>
              Hospital<span className="text-teal-500">DB</span>
            </h1>
          </div>

          <div className="bg-white rounded-2xl shadow-card border border-slate-100 p-8">
            <div className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800">Iniciar sesión</h2>
              <p className="text-slate-400 text-sm mt-1">Ingresa tus credenciales institucionales</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="label">Usuario</label>
                <input
                  className="input"
                  type="text"
                  placeholder="ej. medico1"
                  value={form.username}
                  onChange={e => setForm(p => ({ ...p, username: e.target.value }))}
                  autoComplete="username"
                  required
                />
              </div>

              <div>
                <label className="label">Contraseña</label>
                <input
                  className="input"
                  type="password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  autoComplete="current-password"
                  required
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm animate-fade-in">
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" />
                  </svg>
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl text-white font-semibold text-sm transition-all duration-200 active:scale-[.98] disabled:opacity-60"
                style={{ background: loading ? '#94a3b8' : 'linear-gradient(135deg, #162d5e, #0d9488)' }}
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Verificando...
                  </span>
                ) : 'Ingresar al sistema'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
