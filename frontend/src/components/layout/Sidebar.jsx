import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import api from '../../utils/api.js'

const NAV_ITEMS = [
  { to: '/',              icon: HomeIcon,       label: 'Dashboard',      roles: null },
  { to: '/pacientes',     icon: UsersIcon,      label: 'Pacientes',      roles: null },
  { to: '/citas',         icon: CalendarIcon,   label: 'Citas',          roles: null },
  { to: '/ingresos',      icon: BedIcon,        label: 'Ingresos',       roles: null },
  { to: '/medicamentos',  icon: FlaskIcon,      label: 'Medicamentos',   roles: null },
  { to: '/reportes',      icon: ChartIcon,      label: 'Reportes',       roles: ['ADMIN'] },
  { to: '/admin',         icon: ShieldIcon,     label: 'Administración', roles: ['ADMIN'] },
  { to: '/medicos',       icon: UsersIcon,       label: 'Médicos',        roles: ['ADMIN'] },
  { to: '/enfermeros',    icon: UsersIcon,       label: 'Enfermeros',     roles: ['ADMIN'] },
]

const ROL_BADGE = {
  ADMIN:          { label: 'Administrador', cls: 'bg-teal-100 text-teal-700' },
  MEDICO:         { label: 'Médico',        cls: 'bg-blue-100 text-blue-700' },
  ENFERMERO:      { label: 'Enfermero',     cls: 'bg-purple-100 text-purple-700' },
  RECEPCIONISTA:  { label: 'Recepción',     cls: 'bg-amber-100 text-amber-700' },
}

export default function Sidebar({ onClose }) {
  const { usuario, logout, tieneRol } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try { await api.post('/auth/logout') } catch {}
    logout()
    navigate('/login')
  }

  const rolInfo = ROL_BADGE[usuario?.rol] || { label: usuario?.rol, cls: 'bg-slate-100 text-slate-600' }

  return (
    <aside className="flex flex-col h-full"
           style={{ background: 'linear-gradient(180deg, #0a1628 0%, #0f2044 100%)', width: 240 }}>

      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-6 border-b border-white/10">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
             style={{ background: 'rgba(45,212,191,.2)', border: '1px solid rgba(45,212,191,.3)' }}>
          <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-teal-400" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            <rect x="3" y="3" width="18" height="18" rx="3" />
          </svg>
        </div>
        <span className="text-white font-bold text-lg" style={{ fontFamily: "'Playfair Display', serif" }}>
          Hospital<span className="text-teal-400">DB</span>
        </span>
        {onClose && (
          <button onClick={onClose} className="ml-auto text-white/40 hover:text-white lg:hidden">✕</button>
        )}
      </div>

      {/* Navegación */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(item => {
          if (item.roles && !tieneRol(...item.roles)) return null
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group
                 ${isActive
                   ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                   : 'text-blue-200/70 hover:text-white hover:bg-white/5'
                 }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={`w-4 h-4 shrink-0 transition-colors ${isActive ? 'text-teal-400' : 'text-blue-300/60 group-hover:text-blue-200'}`} />
                  {item.label}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* Usuario */}
      <div className="px-3 py-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-2 mb-2">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-navy-900 shrink-0"
               style={{ background: 'linear-gradient(135deg, #2dd4bf, #14b8a6)' }}>
            {usuario?.username?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-white text-sm font-medium truncate">{usuario?.username}</p>
            <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${rolInfo.cls}`}>
              {rolInfo.label}
            </span>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-300/80 hover:text-red-300 hover:bg-red-500/10 transition-all duration-150"
        >
          <LogoutIcon className="w-4 h-4" />
          Cerrar sesión
        </button>
      </div>
    </aside>
  )
}

// ── Íconos inline (sin dependencia extra) ──────────
function HomeIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
}
function UsersIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" /></svg>
}
function CalendarIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
}
function BedIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9V6a1 1 0 011-1h16a1 1 0 011 1v3" /><path d="M3 9h18v8a1 1 0 01-1 1H4a1 1 0 01-1-1V9z" /><path d="M3 18v2M21 18v2" /><path d="M7 9v4M17 9v4" /></svg>
}
function PillIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.5 20H4a2 2 0 01-2-2V5c0-1.1.9-2 2-2h3.93a2 2 0 011.66.9l.82 1.2a2 2 0 001.66.9H20a2 2 0 012 2v2" /><circle cx="17" cy="17" r="5" /><path d="M14 17h6" /></svg>
}
function FlaskIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3h6M9 3v8.4L4.5 19A1 1 0 005.4 21h13.2a1 1 0 00.9-1.6L15 11.4V3M9 3h6" /></svg>
}
function ChartIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18" /><path d="M18 17V9M13 17V5M8 17v-3" /></svg>
}
function ShieldIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
}
function LogoutIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" /></svg>
}
