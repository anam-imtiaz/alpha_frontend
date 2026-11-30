import axios from 'axios'
import { SessionExpiredError } from './apiError'

const API_URL = import.meta.env.VITE_API_URL as string | undefined
if (!API_URL) throw new Error('VITE_API_URL is not defined. Check your .env file.')

// Token lives in module memory for fast access, persisted to localStorage (remember me)
// or sessionStorage (session-only). On init, prefer localStorage so remembered sessions
// survive browser restarts.
let _token: string | null =
  localStorage.getItem('ao_token') ?? sessionStorage.getItem('ao_token')

export function setToken(token: string, persist = false): void {
  _token = token
  if (persist) {
    localStorage.setItem('ao_token', token)
    sessionStorage.removeItem('ao_token')
  } else {
    sessionStorage.setItem('ao_token', token)
    localStorage.removeItem('ao_token')
  }
}
export function clearToken(): void {
  _token = null
  sessionStorage.removeItem('ao_token')
  localStorage.removeItem('ao_token')
}

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  timeout: 15000,
})

// Attach Bearer token to every request if present
api.interceptors.request.use(config => {
  if (_token) config.headers.Authorization = `Bearer ${_token}`
  return config
})

// On 401 for authenticated requests, clear session and notify AuthContext via custom event.
// Login failures (no token yet) let the error propagate normally so the login form can show it.
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401 && _token) {
      clearToken()
      sessionStorage.removeItem('ao_user')
      localStorage.removeItem('ao_user')
      window.dispatchEvent(new CustomEvent('ao:unauthorized'))
      return Promise.reject(new SessionExpiredError())
    }
    throw err
  }
)

export default api
