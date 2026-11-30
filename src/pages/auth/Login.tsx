import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, Navigate, Link } from 'react-router-dom'
import { Eye, EyeOff, User, Lock, AlertCircle, Loader2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import logoImg from '../../assets/ai-logo-dashboard.png'

export default function Login() {
  const { login, user } = useAuth()
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (user) return <Navigate to="/" replace />

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!username || !password) { setError('Please enter your username and password.'); return }
    setLoading(true)
    const result = await login(username, password, rememberMe)
    setLoading(false)
    if (result.ok) {
      navigate('/', { replace: true })
    } else {
      setError(result.error ?? 'Login failed.')
    }
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 py-12">
      {/* Subtle grid pattern */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{ backgroundImage: 'radial-gradient(#14284b 1px, transparent 1px)', backgroundSize: '28px 28px' }}
      />

      <div className="relative w-full max-w-[440px]">
        {/* Card */}
        <div className="bg-white rounded-3xl overflow-hidden shadow-2xl shadow-[#14284b]/12 border border-gray-100">

          {/* Navy header with logo */}
          <div
            className="relative flex flex-col items-center justify-center px-8 py-10 overflow-hidden"
            style={{ background: 'linear-gradient(135deg, #14284b 0%, #1e3a6b 100%)' }}
          >
            {/* Decorative rings */}
            <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full border border-white/10" />
            <div className="absolute -bottom-8 -left-8 w-32 h-32 rounded-full border border-white/8" />
            <div className="absolute top-4 left-4 w-20 h-20 rounded-full border border-white/6" />

            <img
              src={logoImg}
              alt="Alpha Omega"
              className="relative z-10 h-10 w-auto object-contain"
              style={{ filter: 'brightness(0) invert(1)' }}
            />
          </div>

          {/* Form section */}
          <div className="px-8 py-8">
            <div className="mb-7">
              <h2 className="text-xl font-bold text-[#14284b]">Welcome back</h2>
              <p className="mt-1 text-sm text-gray-400">Sign in to continue to your dashboard</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Username */}
              <div className="group">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Username
                </label>
                <div className="relative">
                  <User size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-[#14284b] transition-colors" />
                  <input
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={e => { setUsername(e.target.value); setError('') }}
                    placeholder="Enter your username"
                    className="w-full pl-11 pr-4 py-3 text-sm border border-gray-100 rounded-xl bg-gray-50/50 text-gray-800 placeholder-gray-300 outline-none transition-all duration-200 focus:border-[#14284b]/30 focus:ring-3 focus:ring-[#14284b]/8 focus:bg-white hover:border-gray-200"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="group">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider">Password</label>
                  <Link to="/forgot-password" className="text-xs text-[#14284b]/60 font-medium hover:text-[#14284b] transition-colors">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-[#14284b] transition-colors" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={e => { setPassword(e.target.value); setError('') }}
                    placeholder="••••••••"
                    className="w-full pl-11 pr-12 py-3 text-sm border border-gray-100 rounded-xl bg-gray-50/50 text-gray-800 placeholder-gray-300 outline-none transition-all duration-200 focus:border-[#14284b]/30 focus:ring-3 focus:ring-[#14284b]/8 focus:bg-white hover:border-gray-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 hover:text-[#14284b] transition-colors"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Remember me */}
              <label className="flex items-center gap-2.5 cursor-pointer select-none w-fit">
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                    className="peer sr-only"
                  />
                  <div className="w-4 h-4 rounded border border-gray-200 bg-gray-50/50 peer-checked:bg-[#14284b] peer-checked:border-[#14284b] transition-colors" />
                  <svg
                    className="absolute inset-0 w-4 h-4 text-white opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none"
                    viewBox="0 0 16 16" fill="none"
                  >
                    <path d="M3.5 8l3 3 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <span className="text-xs text-gray-500">Remember me</span>
              </label>

              {/* Error */}
              {error && (
                <div className="flex items-center gap-2.5 bg-red-50 border border-red-100 text-red-500 text-xs px-4 py-3 rounded-xl">
                  <AlertCircle size={14} className="shrink-0" />
                  {error}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2.5 text-white font-semibold py-3.5 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
                style={{
                  background: loading ? '#14284b99' : 'linear-gradient(135deg, #14284b 0%, #1e3a6b 100%)',
                  boxShadow: loading ? 'none' : '0 4px 16px rgba(20,40,75,0.35)',
                }}
              >
                {loading ? (
                  <><Loader2 size={16} className="animate-spin" />Signing in…</>
                ) : (
                  'Sign In'
                )}
              </button>
            </form>

          </div>
        </div>

        <p className="mt-5 text-center text-[11px] text-gray-300">
          © {new Date().getFullYear()} Alpha Omega · Admin Panel v1.0
        </p>
      </div>
    </div>
  )
}
