// ─── Modal ────────────────────────────────────
export function Modal({ open, onClose, title, children, size = 'md' }) {
  if (!open) return null
  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className={`relative w-full ${widths[size]} bg-white rounded-2xl shadow-xl border border-slate-100 animate-slide-up`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-800">{title}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  )
}

// ─── Spinner ──────────────────────────────────
export function Spinner({ size = 'md' }) {
  const s = { sm: 'w-4 h-4', md: 'w-7 h-7', lg: 'w-10 h-10' }
  return (
    <div className="flex items-center justify-center p-8">
      <svg className={`animate-spin ${s[size]} text-teal-500`} viewBox="0 0 24 24" fill="none">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
    </div>
  )
}

// ─── EmptyState ───────────────────────────────
export function EmptyState({ icon = '📭', title = 'Sin resultados', description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <span className="text-5xl mb-4">{icon}</span>
      <h3 className="text-base font-semibold text-slate-700 mb-1">{title}</h3>
      {description && <p className="text-sm text-slate-400 mb-4 max-w-xs">{description}</p>}
      {action}
    </div>
  )
}

// ─── StatCard ─────────────────────────────────
export function StatCard({ label, value, icon, color = 'teal', trend }) {
  const colors = {
    teal:   { bg: 'bg-teal-50',   text: 'text-teal-600',   icon: 'bg-teal-100' },
    blue:   { bg: 'bg-blue-50',   text: 'text-blue-600',   icon: 'bg-blue-100' },
    amber:  { bg: 'bg-amber-50',  text: 'text-amber-600',  icon: 'bg-amber-100' },
    red:    { bg: 'bg-red-50',    text: 'text-red-600',    icon: 'bg-red-100' },
    navy:   { bg: 'bg-slate-50',  text: 'text-slate-700',  icon: 'bg-slate-100' },
  }
  const c = colors[color] || colors.teal
  return (
    <div className="card flex items-start gap-4">
      {icon && (
        <div className={`${c.icon} ${c.text} rounded-xl w-11 h-11 flex items-center justify-center text-xl shrink-0`}>
          {icon}
        </div>
      )}
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{label}</p>
        <p className={`text-2xl font-bold mt-0.5 ${c.text}`}>{value ?? '—'}</p>
        {trend && <p className="text-xs text-slate-400 mt-0.5">{trend}</p>}
      </div>
    </div>
  )
}

// ─── Table ────────────────────────────────────
export function Table({ columns, data, onRowClick }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-slate-50 border-b border-slate-100">
          <tr>
            {columns.map(col => (
              <th key={col.key} className="table-header" style={{ width: col.width }}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr
              key={row.id ?? i}
              onClick={() => onRowClick?.(row)}
              className={`transition-colors ${onRowClick ? 'cursor-pointer hover:bg-slate-50' : ''}`}
            >
              {columns.map(col => (
                <td key={col.key} className="table-cell">
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ─── Pagination ───────────────────────────────
export function Pagination({ page, total, limit, onPage }) {
  const totalPages = Math.ceil(total / limit)
  if (totalPages <= 1) return null
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
      <p className="text-xs text-slate-400">
        {(page - 1) * limit + 1}–{Math.min(page * limit, total)} de {total}
      </p>
      <div className="flex gap-1">
        <button
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >← Anterior</button>
        <button
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
          className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >Siguiente →</button>
      </div>
    </div>
  )
}

// ─── Alert / Toast ────────────────────────────
export function Alert({ type = 'error', message, onClose }) {
  const styles = {
    error:   'bg-red-50 border-red-200 text-red-700',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    warn:    'bg-amber-50 border-amber-200 text-amber-700',
    info:    'bg-blue-50 border-blue-200 text-blue-700',
  }
  if (!message) return null
  return (
    <div className={`flex items-start gap-2 p-3 rounded-lg border text-sm animate-fade-in ${styles[type]}`}>
      <span className="shrink-0 mt-0.5">
        {type === 'success' ? '✓' : type === 'warn' ? '⚠' : type === 'info' ? 'ℹ' : '✕'}
      </span>
      <span className="flex-1">{message}</span>
      {onClose && (
        <button onClick={onClose} className="shrink-0 opacity-60 hover:opacity-100">✕</button>
      )}
    </div>
  )
}

// ─── Badge helpers ────────────────────────────
export function EstadoCitaBadge({ estado }) {
  const map = {
    PROGRAMADA: 'badge-blue',
    COMPLETADA: 'badge-green',
    CANCELADA:  'badge-red',
    NO_ASISTIO: 'badge-yellow',
  }
  const labels = {
    PROGRAMADA: 'Programada',
    COMPLETADA: 'Completada',
    CANCELADA:  'Cancelada',
    NO_ASISTIO: 'No asistió',
  }
  return <span className={`badge ${map[estado] ?? 'badge-gray'}`}>{labels[estado] ?? estado}</span>
}

export function EstadoIngresoBadge({ estado }) {
  const map    = { ACTIVO: 'badge-green', ALTA: 'badge-blue', TRASLADO: 'badge-yellow', FALLECIDO: 'badge-gray' }
  const labels = { ACTIVO: 'Activo', ALTA: 'Alta', TRASLADO: 'Traslado', FALLECIDO: 'Fallecido' }
  return <span className={`badge ${map[estado] ?? 'badge-gray'}`}>{labels[estado] ?? estado}</span>
}

export function RolBadge({ rol }) {
  const map    = { ADMIN: 'badge-green', MEDICO: 'badge-blue', ENFERMERO: 'bg-purple-100 text-purple-700 badge', RECEPCIONISTA: 'badge-yellow' }
  const labels = { ADMIN: 'Admin', MEDICO: 'Médico', ENFERMERO: 'Enfermero', RECEPCIONISTA: 'Recepción' }
  return <span className={map[rol] ?? 'badge-gray'}>{labels[rol] ?? rol}</span>
}
