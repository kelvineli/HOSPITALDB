import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import Layout from './components/layout/Layout.jsx'

// Pages
import Login         from './pages/auth/Login.jsx'
import Dashboard     from './pages/Dashboard.jsx'
import Pacientes     from './pages/pacientes/Pacientes.jsx'
import PacienteDetalle from './pages/pacientes/PacienteDetalle.jsx'
import Citas         from './pages/citas/Citas.jsx'
import CitaDetalle   from './pages/citas/CitaDetalle.jsx'
import Medicamentos  from './pages/medicamentos/Medicamentos.jsx'
import Ingresos      from './pages/ingresos/Ingresos.jsx'
import Prescripciones from './pages/prescripciones/Prescripciones.jsx'
import Admin         from './pages/admin/Admin.jsx'
import Reportes      from './pages/reportes/Reportes.jsx'
import Diagnosticos  from './pages/diagnosticos/Diagnosticos.jsx'
import Medicos       from './pages/medicos/Medicos.jsx'
import Enfermeros    from './pages/enfermeros/Enfermeros.jsx'

// Ruta protegida — requiere autenticación
function ProtectedRoute({ children, roles }) {
  const { usuario, loading } = useAuth()
  if (loading) return <div className="flex h-screen items-center justify-center text-slate-400">Cargando...</div>
  if (!usuario) return <Navigate to="/login" replace />
  if (roles && !roles.includes(usuario.rol)) return <Navigate to="/" replace />
  return children
}

function AppRoutes() {
  const { usuario } = useAuth()

  return (
    <Routes>
      <Route path="/login" element={usuario ? <Navigate to="/" /> : <Login />} />

      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />

        <Route path="pacientes">
          <Route index    element={<Pacientes />} />
          <Route path=":id" element={<PacienteDetalle />} />
        </Route>

        <Route path="citas">
          <Route index    element={<Citas />} />
          <Route path=":id" element={<CitaDetalle />} />
        </Route>
        <Route path="medicamentos"   element={<Medicamentos />} />
        <Route path="ingresos"       element={<Ingresos />} />
        <Route path="prescripciones" element={<Prescripciones />} />
        <Route path="diagnosticos"   element={<Diagnosticos />} />
        <Route path="reportes"       element={<ProtectedRoute roles={['ADMIN']}><Reportes /></ProtectedRoute>} />
        <Route path="admin"          element={<ProtectedRoute roles={['ADMIN']}><Admin /></ProtectedRoute>} />
        <Route path="medicos"        element={<Medicos />} />
        <Route path="enfermeros"     element={<Enfermeros />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
