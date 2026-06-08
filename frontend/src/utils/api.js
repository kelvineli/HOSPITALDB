import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
})

// Inyectar token JWT en cada request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('hdb_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Redirigir al login si el token expira
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401 || err.response?.status === 403) {
      localStorage.removeItem('hdb_token')
      localStorage.removeItem('hdb_usuario')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api
