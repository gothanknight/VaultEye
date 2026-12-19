import axios from 'axios'

// All requests go to /api/... which Vite proxies to http://127.0.0.1:8000/...
const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Attach the stored JWT to every request automatically.
// Token is written to localStorage by supabase.js on login.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('vaulteye_token')
    if (token) {
      config.headers = config.headers ?? {}
      config.headers['Authorization'] = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

export default api
