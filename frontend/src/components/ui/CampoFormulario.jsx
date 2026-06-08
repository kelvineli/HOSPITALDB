// ─────────────────────────────────────────────
// Componente CampoFormulario
// Input con label, error inline y contador de dígitos
// ─────────────────────────────────────────────

/**
 * Props:
 *  label, name, value, onChange, onBlur, error,
 *  type, placeholder, required, hint, as ('input'|'select'|'textarea'),
 *  children (para opciones de select), rows, disabled, maxLength
 */
export default function CampoFormulario({
  label, name, value, onChange, onBlur, error,
  type = 'text', placeholder, required, hint,
  as: Tag = 'input', children, rows = 3,
  disabled, maxLength, className = '',
}) {
  const hasError = Boolean(error)

  const baseClass = [
    'w-full px-3 py-2 rounded-lg border text-sm text-slate-800 placeholder-slate-400 outline-none',
    'transition-all duration-150',
    hasError
      ? 'border-red-400 bg-red-50 focus:ring-2 focus:ring-red-300 focus:border-red-400'
      : 'border-slate-200 bg-white focus:ring-2 focus:ring-teal-400 focus:border-teal-400',
    disabled ? 'opacity-60 cursor-not-allowed' : '',
    className,
  ].filter(Boolean).join(' ')

  return (
    <div>
      {label && (
        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
          {label}
          {required && <span className="text-red-400 ml-0.5">*</span>}
        </label>
      )}

      {Tag === 'textarea' ? (
        <textarea
          className={baseClass}
          name={name}
          value={value}
          rows={rows}
          placeholder={placeholder}
          disabled={disabled}
          onChange={e => onChange?.(name, e.target.value)}
          onBlur={e => onBlur?.(name, e.target.value)}
        />
      ) : Tag === 'select' ? (
        <select
          className={baseClass}
          name={name}
          value={value}
          disabled={disabled}
          onChange={e => onChange?.(name, e.target.value)}
          onBlur={e => onBlur?.(name, e.target.value)}
        >
          {children}
        </select>
      ) : (
        <input
          className={baseClass}
          type={type}
          name={name}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          maxLength={maxLength}
          onChange={e => onChange?.(name, e.target.value)}
          onBlur={e => onBlur?.(name, e.target.value)}
        />
      )}

      {/* Contador para DPI y teléfono */}
      {(name === 'dpi' || name === 'telefono') && value && (
        <p className="text-xs mt-0.5 tabular-nums" style={{ color: hasError ? '#ef4444' : '#94a3b8' }}>
          {value.replace(/[^\d]/g, '').length}
          {name === 'dpi' ? ' / 13 dígitos' : ' / 8 dígitos'}
        </p>
      )}

      {/* Hint informativo (solo si no hay error) */}
      {hint && !error && (
        <p className="text-xs text-slate-400 mt-0.5">{hint}</p>
      )}

      {/* Error */}
      {error && (
        <p className="flex items-center gap-1 text-xs text-red-500 mt-1 animate-fade-in">
          <svg className="w-3 h-3 shrink-0" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd"/>
          </svg>
          {error}
        </p>
      )}
    </div>
  )
}
