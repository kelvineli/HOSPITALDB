import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid
} from 'recharts'
import { Spinner, StatCard } from '../../components/ui/index.jsx'
import api from '../../utils/api.js'

const MESES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
const COLORS = ['#14b8a6','#162d5e','#f59e0b','#ef4444','#8b5cf6','#0ea5e9','#10b981','#f97316']

export default function Reportes() {
  const [resumen,   setResumen]   = useState(null)
  const [citasMes,  setCitasMes]  = useState([])
  const [meds,      setMeds]      = useState([])
  const [ocupacion, setOcupacion] = useState([])
  const [edad,      setEdad]      = useState(null)
  const [loading,   setLoading]   = useState(true)

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true)
      try {
        const [r, c, m, o, e] = await Promise.all([
          api.get('/reportes/resumen'),
          api.get('/reportes/citas-por-mes'),
          api.get('/reportes/medicamentos-top'),
          api.get('/reportes/ocupacion-areas'),
          api.get('/reportes/edad-promedio'),
        ])
        setResumen(r.data)
        // Transformar citas por mes en serie de tiempo
        const mapa = {}
        c.data.forEach(row => {
          const k = `${row.anio}-${String(row.mes).padStart(2,'0')}`
          if (!mapa[k]) mapa[k] = { mes: MESES[parseInt(row.mes)-1], PROGRAMADA: 0, COMPLETADA: 0, CANCELADA: 0 }
          mapa[k][row.estado] = (mapa[k][row.estado] || 0) + Number(row.total)
        })
        setCitasMes(Object.entries(mapa).sort().slice(-8).map(([,v]) => v))
        setMeds(m.data.slice(0, 8))
        setOcupacion(o.data)
        setEdad(e.data)
      } catch {}
      setLoading(false)
    }
    fetchAll()
  }, [])

  if (loading) return <Spinner />

  const tasaOcupacion = ocupacion.length
    ? (ocupacion.reduce((acc, a) => acc + Number(a.porcentaje_ocupacion), 0) / ocupacion.length).toFixed(1)
    : 0

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily:"'Playfair Display',serif" }}>
          Reportes y Análisis
        </h2>
        <p className="text-sm text-slate-400">Tablero de indicadores clave — conectar a Power BI para análisis avanzado</p>
      </div>

      {/* KPIs */}
      {resumen && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard label="Pacientes activos"    value={resumen.totalPacientes}         icon="👤" color="navy" />
          <StatCard label="Citas hoy"            value={resumen.citasHoy}               icon="📅" color="teal" />
          <StatCard label="Hospitalizados"       value={resumen.ingresosActivos}         icon="🛏"  color="blue" />
          <StatCard label="Stock crítico"        value={resumen.medicamentosStockBajo}   icon="⚠️" color={resumen.medicamentosStockBajo > 0 ? 'red' : 'teal'} />
          {/* Campo calculado: tasa ocupación */}
          <StatCard label="Tasa de ocupación"   value={`${tasaOcupacion}%`}            icon="📊" color="amber" trend="Promedio todas las áreas" />
        </div>
      )}

      {/* Campo calculado: promedio de edad */}
      {edad && (
        <div className="card flex items-center gap-6 py-4">
          <div className="text-center px-6 border-r border-slate-100">
            <p className="text-3xl font-bold text-teal-600">{edad.edad_promedio}</p>
            <p className="text-xs text-slate-400 mt-1">Edad promedio pacientes</p>
          </div>
          <div className="text-center px-6 border-r border-slate-100">
            <p className="text-2xl font-bold text-slate-700">{edad.edad_minima}</p>
            <p className="text-xs text-slate-400 mt-1">Edad mínima</p>
          </div>
          <div className="text-center px-6">
            <p className="text-2xl font-bold text-slate-700">{edad.edad_maxima}</p>
            <p className="text-xs text-slate-400 mt-1">Edad máxima</p>
          </div>
          <div className="ml-4 flex-1 text-sm text-slate-400 hidden lg:block">
            <p className="font-medium text-slate-600 mb-1">Interpretación</p>
            <p>La edad promedio de {edad.edad_promedio} años indica una población adulta. Se recomienda reforzar programas de atención geriátrica y preventiva para el rango de mayor concentración.</p>
          </div>
        </div>
      )}

      {/* Tablero 1: Citas por mes (stacked) */}
      <div className="card">
        <h3 className="text-sm font-semibold text-slate-700 mb-1">Tablero 1 — Citas por mes y estado</h3>
        <p className="text-xs text-slate-400 mb-4">Distribución de citas programadas, completadas y canceladas en los últimos 8 meses</p>
        {citasMes.length > 0 ? (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={citasMes} margin={{ left: -15, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="mes" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="COMPLETADA" stackId="a" fill="#10b981" radius={[0,0,0,0]} name="Completadas" />
              <Bar dataKey="PROGRAMADA" stackId="a" fill="#14b8a6" radius={[0,0,0,0]} name="Programadas" />
              <Bar dataKey="CANCELADA"  stackId="a" fill="#f59e0b" radius={[4,4,0,0]} name="Canceladas" />
            </BarChart>
          </ResponsiveContainer>
        ) : <p className="text-sm text-slate-400 text-center py-10">Sin datos suficientes</p>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Tablero 2: Medicamentos más prescritos */}
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-700 mb-1">Tablero 2 — Medicamentos más prescritos</h3>
          <p className="text-xs text-slate-400 mb-4">Top 8 medicamentos por número de prescripciones</p>
          {meds.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={meds} layout="vertical" margin={{ left: 10, right: 20 }}>
                <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="nombre" tick={{ fontSize: 10, fill: '#475569' }} width={100} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Bar dataKey="total_prescripciones" radius={[0,4,4,0]} name="Prescripciones">
                  {meds.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-slate-400 text-center py-10">Sin datos</p>}
        </div>

        {/* Tablero 3: Ocupación por área (pie) */}
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-700 mb-1">Tablero 3 — Ocupación por área</h3>
          <p className="text-xs text-slate-400 mb-4">Porcentaje de ocupación actual por área hospitalaria</p>
          {ocupacion.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={ocupacion} dataKey="ocupados" nameKey="area" cx="50%" cy="50%" outerRadius={70} paddingAngle={2}>
                    {ocupacion.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v, n, p) => [`${p.payload.porcentaje_ocupacion}% (${v}/${p.payload.capacidad})`, p.payload.area]} contentStyle={{ borderRadius: 8, fontSize: 11 }} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-2 space-y-1">
                {ocupacion.map((a, i) => {
                  const pct = Number(a.porcentaje_ocupacion)
                  return (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                      <span className="text-slate-600 flex-1">{a.area}</span>
                      <span className={`font-semibold ${pct >= 90 ? 'text-red-500' : pct >= 70 ? 'text-amber-500' : 'text-emerald-600'}`}>{pct}%</span>
                    </div>
                  )
                })}
              </div>
            </>
          ) : <p className="text-sm text-slate-400 text-center py-10">Sin datos</p>}
        </div>
      </div>
    </div>
  )
}
