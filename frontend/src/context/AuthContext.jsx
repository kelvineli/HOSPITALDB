import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [token, setToken]     = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Restaurar sesión desde localStorage al recargar
    const t = localStorage.getItem('hdb_token')
    const u = localStorage.getItem('hdb_usuario')
    if (t && u) {
      setToken(t)
      setUsuario(JSON.parse(u))
    }
    setLoading(false)
  }, [])

  const login = (tokenRecibido, usuarioRecibido) => {
    localStorage.setItem('hdb_token',   tokenRecibido)
    localStorage.setItem('hdb_usuario', JSON.stringify(usuarioRecibido))
    setToken(tokenRecibido)
    setUsuario(usuarioRecibido)
  }

  const logout = () => {
    localStorage.removeItem('hdb_token')
    localStorage.removeItem('hdb_usuario')
    setToken(null)
    setUsuario(null)
  }

  const tieneRol = (...roles) => roles.includes(usuario?.rol)

  return (
    <AuthContext.Provider value={{ usuario, token, loading, login, logout, tieneRol }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
