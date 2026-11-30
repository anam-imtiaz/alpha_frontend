import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Lock, Eye, EyeOff, AlertCircle, Loader2, ArrowLeft, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import api from '../../lib/axios'
import { extractApiMessage } from '../../lib/apiError'
import logoImg from '../../assets/ai-logo-dashboard.png'
import PasswordStrengthMeter, { passwordMeetsRequirements } from '../../components/PasswordStrengthMeter'

interface LocationState {
  email?: string
  token?: string
}

export default function ResetPassword() {
  const { user } = useAuth()
  const location = useLocation()
  const state = (location.state ?? {}) as LocationState
  const email = state.email ?? ''
  const token = state.token ?? ''

  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  if (user) return <Navigate to="/" replace />

  // Guard: must arrive via the OTP flow
  if (!email || !token) {
    return <Navigate to="/forgot-password" replace />
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!password) { setError('Please enter a new password.'); return }
    if (!passwordMeetsRequirements(password)) { setError('Password does not meet the requirements shown below.'); return }
    if (password !== passwordConfirmation) { setError('Passwords do not match.'); return }

    setLoading(true)
    try {
      await api.post('/reset-password', {
        email,
        token,
        password,
        password_confirmation: passwordConfirmation,
      })
      setSuccess(true)
    } catch (err: unknown) {
      setError(extractApiMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 py-12">
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{ backgroundImage: 'radial-gradient(#14284b 1px, transparent 1px)', backgroundSize: '28px 28px' }}
      />

      <div className="relative w-full max-w-[440px]">
        <div className="bg-white rounded-3xl overflow-hidden shadow-2xl shadow-[#14284b]/12 border border-gray-100">

          {/* Navy header */}
          <div
            className="relative flex flex-col items-center justify-center px-8 py-10 overflow-hidden"
            style={{ background: 'linear-gradient(135deg, #14284b 0%, #1e3a6b 100%)' }}
          >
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

          <div className="px-8 py-8">

            {/* Success */}
            {success ? (
              <div className="flex flex-col items-center text-center py-4">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5"
                  style={{ background: 'linear-gradient(135deg, #14284b 0%, #1e3a6b 100%)' }}
                >
                  <CheckCircle2 size={26} className="text-white" />
                </div>
                <h2 className="text-xl font-bold text-[#14284b] mb-2">Password reset!</h2>
                <p className="text-sm text-gray-400 leading-relaxed mb-8">
                  Your password has been updated. You can now sign in with your new password.
                </p>
                <Link
                  to="/login"
                  className="flex items-center gap-2 text-sm font-semibold text-[#14284b] hover:opacity-70 transition-opacity"
                >
                  <ArrowLeft size={15} />
                  Back to Sign In
                </Link>
              </div>
            ) : (
              /* Form */
              <>
                <div className="mb-7">
                  <h2 className="text-xl font-bold text-[#14284b]">Set new password</h2>
                  <p className="mt-1 text-sm text-gray-400">
                    Must be at least 12 characters with uppercase, lowercase, number, and special character.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">

                  <div className="group">
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                      New password
                    </label>
                    <div className="relative">
                      <Lock size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-[#14284b] transition-colors" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        autoFocus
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
                    <PasswordStrengthMeter password={password} />
                  </div>

                  <div className="group">
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                      Confirm password
                    </label>
                    <div className="relative">
                      <Lock size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-[#14284b] transition-colors" />
                      <input
                        type={showConfirm ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={passwordConfirmation}
                        onChange={e => { setPasswordConfirmation(e.target.value); setError('') }}
                        placeholder="••••••••"
                        className="w-full pl-11 pr-12 py-3 text-sm border border-gray-100 rounded-xl bg-gray-50/50 text-gray-800 placeholder-gray-300 outline-none transition-all duration-200 focus:border-[#14284b]/30 focus:ring-3 focus:ring-[#14284b]/8 focus:bg-white hover:border-gray-200"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm(v => !v)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 hover:text-[#14284b] transition-colors"
                      >
                        {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    {passwordConfirmation && (
                      <p
                        className="text-[10px] mt-1 font-medium"
                        style={{ color: password === passwordConfirmation ? '#22c55e' : '#ef4444' }}
                      >
                        {password === passwordConfirmation ? 'Passwords match' : 'Passwords do not match'}
                      </p>
                    )}
                  </div>

                  {error && (
                    <div className="flex items-center gap-2.5 bg-red-50 border border-red-100 text-red-500 text-xs px-4 py-3 rounded-xl">
                      <AlertCircle size={14} className="shrink-0" />
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2.5 text-white font-semibold py-3.5 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
                    style={{
                      background: loading ? '#14284b99' : 'linear-gradient(135deg, #14284b 0%, #1e3a6b 100%)',
                      boxShadow: loading ? 'none' : '0 4px 16px rgba(20,40,75,0.35)',
                    }}
                  >
                    {loading ? <><Loader2 size={16} className="animate-spin" />Resetting…</> : 'Reset Password'}
                  </button>

                  <div className="text-center pt-1">
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-[#14284b] transition-colors font-medium"
                    >
                      <ArrowLeft size={12} />
                      Back to Sign In
                    </Link>
                  </div>
                </form>
              </>
            )}

          </div>
        </div>

        <p className="mt-5 text-center text-[11px] text-gray-300">
          © {new Date().getFullYear()} Alpha Omega · Admin Panel v1.0
        </p>
      </div>
    </div>
  )
}
