import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { useAuth } from '../context/AuthContext.jsx'
import { StatCard, Spinner } from '../components/ui/index.jsx'
import api from '../utils/api.js'

const MESES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']

export default function Dashboard() {
  const { usuario, tieneRol } = useAuth()
  const navigate = useNavigate()
  const [resumen,   setResumen]   = useState(null)
  const [citasMes,  setCitasMes]  = useState([])
  const [meds,      setMeds]      = useState([])
  const [ocupacion, setOcupacion] = useState([])
  const [loading,   setLoading]   = useState(true)

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true)
      try {
        if (tieneRol('ADMIN')) {
          const [r, c, m, o] = await Promise.all([
            api.get('/reportes/resumen'),
            api.get('/reportes/citas-por-mes'),
            api.get('/reportes/medicamentos-top'),
            api.get('/reportes/ocupacion-areas'),
          ])
          setResumen(r.data)
          // Agrupar citas por mes
          const mapa = {}
          c.data.forEach(row => {
            const k = `${row.anio}-${String(row.mes).padStart(2,'0')}`
            mapa[k] = (mapa[k] || 0) + Number(row.total)
          })
          const sorted = Object.entries(mapa).sort().slice(-6).map(([k, total]) => ({
            mes: MESES[parseInt(k.split('-')[1]) - 1],
            total,
          }))
          setCitasMes(sorted)
          setMeds(m.data.slice(0, 5))
          setOcupacion(o.data)
        }
      } catch {}
      setLoading(false)
    }
    fetchAll()
  }, [])

  if (loading) return <Spinner />

  const hora = new Date().getHours()
  const saludo = hora < 12 ? 'Buenos días' : hora < 18 ? 'Buenas tardes' : 'Buenas noches'

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="animate-fade-in">
        <h2 className="text-2xl font-bold text-slate-800" style={{ fontFamily: "'Playfair Display', serif" }}>
          {saludo}, <span className="text-teal-600">{usuario?.username}</span>
        </h2>
        <p className="text-slate-400 text-sm mt-0.5">
          {new Date().toLocaleDateString('es-GT', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Stats rápidas (solo ADMIN ve los números de reportes) */}
      {tieneRol('ADMIN') && resumen && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-slide-up">
          <StatCard label="Pacientes activos" value={resumen.totalPacientes} icon="👤" color="navy" />
          <StatCard label="Citas hoy"         value={resumen.citasHoy}       icon="📅" color="teal" />
          <StatCard label="Ingresos activos"  value={resumen.ingresosActivos} icon="🛏"  color="blue" />
          <StatCard
            label="Stock bajo mínimo"
            value={resumen.medicamentosStockBajo}
            icon="⚠️"
            color={resumen.medicamentosStockBajo > 0 ? 'red' : 'teal'}
          />
        </div>
      )}

      {/* Accesos rápidos para roles no-admin */}
      {!tieneRol('ADMIN') && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 animate-slide-up">
          {[
            { label: 'Ir a Pacientes',    to: '/pacientes',    icon: '👤', show: true },
            { label: 'Ir a Citas',        to: '/citas',        icon: '📅', show: true },
            { label: 'Ir a Ingresos',     to: '/ingresos',     icon: '🛏',  show: true },
            { label: 'Medicamentos',      to: '/medicamentos', icon: '🧪', show: true },
          ].filter(i => i.show).map(item => (
            <button
              key={item.to}
              onClick={() => navigate(item.to)}
              className="card flex flex-col items-center gap-2 p-6 hover:shadow-md hover:border-teal-200 transition-all duration-200 cursor-pointer"
            >
              <span className="text-3xl">{item.icon}</span>
              <span className="text-sm font-medium text-slate-700">{item.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Gráficas — solo ADMIN */}
      {tieneRol('ADMIN') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* Citas por mes */}
          <div className="card lg:col-span-2">
            <h3 className="text-sm font-semibold text-slate-700 mb-4">Citas últimos 6 meses</h3>
            {citasMes.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={citasMes} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="mes" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                    cursor={{ fill: 'rgba(45,212,191,.08)' }}
                  />
                  <Bar dataKey="total" radius={[6,6,0,0]} name="Citas">
                    {citasMes.map((_, i) => (
                      <Cell key={i} fill={i === citasMes.length - 1 ? '#14b8a6' : '#cbd5e1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-slate-400 text-center py-12">Sin datos disponibles</p>
            )}
          </div>

          {/* Medicamentos top */}
          <div className="card">
            <h3 className="text-sm font-semibold text-slate-700 mb-4">Top medicamentos prescritos</h3>
            <div className="space-y-3">
              {meds.length > 0 ? meds.map((m, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs font-bold text-slate-400 w-4">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-slate-700 truncate">{m.nombre}</p>
                    <div className="mt-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-400 rounded-full transition-all"
                        style={{ width: `${Math.round((m.total_prescripciones / meds[0].total_prescripciones) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 tabular-nums">{m.total_prescripciones}</span>
                </div>
              )) : (
                <p className="text-sm text-slate-400 text-center py-8">Sin datos</p>
              )}
            </div>
          </div>

          {/* Ocupación áreas */}
          <div className="card lg:col-span-3">
            <h3 className="text-sm font-semibold text-slate-700 mb-4">Ocupación por área hospitalaria</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {ocupacion.map((area, i) => {
                const pct = Number(area.porcentaje_ocupacion) || 0
                const color = pct >= 90 ? '#ef4444' : pct >= 70 ? '#f59e0b' : '#10b981'
                return (
                  <div key={i} className="p-3 rounded-xl border border-slate-100 bg-slate-50">
                    <p className="text-xs font-medium text-slate-700 mb-2 truncate">{area.area}</p>
                    <div className="flex items-end gap-2">
                      <span className="text-xl font-bold" style={{ color }}>{pct}%</span>
                      <span className="text-xs text-slate-400 mb-0.5">{area.ocupados}/{area.capacidad}</span>
                    </div>
                    <div className="mt-2 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
