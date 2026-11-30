import { useState, useRef, useEffect, useCallback } from 'react'
import type { FormEvent, KeyboardEvent, ClipboardEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Mail, AlertCircle, Loader2, ArrowLeft, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import api from '../../lib/axios'
import { extractApiMessage } from '../../lib/apiError'
import logoImg from '../../assets/ai-logo-dashboard.png'

const OTP_LENGTH = 6
const RESEND_COOLDOWN = 60

export default function ForgotPassword() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [step, setStep] = useState<'email' | 'otp'>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)

  const otpRefs = useRef<(HTMLInputElement | null)[]>([])
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    return () => { if (cooldownRef.current) clearInterval(cooldownRef.current) }
  }, [])

  const startCooldown = useCallback(() => {
    setResendCooldown(RESEND_COOLDOWN)
    cooldownRef.current = setInterval(() => {
      setResendCooldown(prev => {
        if (prev <= 1) { clearInterval(cooldownRef.current!); return 0 }
        return prev - 1
      })
    }, 1000)
  }, [])

  if (user) return <Navigate to="/" replace />

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email) { setError('Please enter your email address.'); return }
    setLoading(true)
    try {
      await api.post('/forgot-password', { email })
      setStep('otp')
      setOtp(Array(OTP_LENGTH).fill(''))
      startCooldown()
      setTimeout(() => otpRefs.current[0]?.focus(), 50)
    } catch (err: unknown) {
      setError(extractApiMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const handleOtpChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1)
    const next = [...otp]
    next[index] = digit
    setOtp(next)
    setError('')
    if (digit && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (otp[index]) {
        const next = [...otp]
        next[index] = ''
        setOtp(next)
      } else if (index > 0) {
        otpRefs.current[index - 1]?.focus()
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH)
    if (!pasted) return
    const next = Array(OTP_LENGTH).fill('')
    pasted.split('').forEach((ch, i) => { next[i] = ch })
    setOtp(next)
    setError('')
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1)
    otpRefs.current[focusIdx]?.focus()
  }

  const handleOtpSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const code = otp.join('')
    if (code.length < OTP_LENGTH) { setError('Please enter the complete 6-digit code.'); return }
    setLoading(true)
    try {
      await api.post('/verify-reset-token', { email, token: code })
      navigate('/reset-password', { state: { email, token: code }, replace: true })
    } catch (err: unknown) {
      setError(extractApiMessage(err))
      setOtp(Array(OTP_LENGTH).fill(''))
      setTimeout(() => otpRefs.current[0]?.focus(), 50)
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    if (resendCooldown > 0) return
    setError('')
    setLoading(true)
    try {
      await api.post('/forgot-password', { email })
      setOtp(Array(OTP_LENGTH).fill(''))
      startCooldown()
      setTimeout(() => otpRefs.current[0]?.focus(), 50)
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

            {/* Step 1: Email */}
            {step === 'email' && (
              <>
                <div className="mb-7">
                  <h2 className="text-xl font-bold text-[#14284b]">Forgot password?</h2>
                  <p className="mt-1 text-sm text-gray-400">
                    Enter your email and we'll send you a one-time code.
                  </p>
                </div>

                <form onSubmit={handleEmailSubmit} className="space-y-5">
                  <div className="group">
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-[#14284b] transition-colors" />
                      <input
                        type="email"
                        autoComplete="email"
                        autoFocus
                        value={email}
                        onChange={e => { setEmail(e.target.value); setError('') }}
                        placeholder="admin@alphaomega.com"
                        className="w-full pl-11 pr-4 py-3 text-sm border border-gray-100 rounded-xl bg-gray-50/50 text-gray-800 placeholder-gray-300 outline-none transition-all duration-200 focus:border-[#14284b]/30 focus:ring-3 focus:ring-[#14284b]/8 focus:bg-white hover:border-gray-200"
                      />
                    </div>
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
                    {loading ? <><Loader2 size={16} className="animate-spin" />Sending…</> : 'Send Code'}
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

            {/* Step 2: OTP */}
            {step === 'otp' && (
              <>
                <div className="mb-7">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 bg-[#14284b]/8">
                    <ShieldCheck size={22} className="text-[#14284b]" />
                  </div>
                  <h2 className="text-xl font-bold text-[#14284b]">Enter your code</h2>
                  <p className="mt-1 text-sm text-gray-400 leading-relaxed">
                    We sent a 6-digit code to{' '}
                    <span className="font-semibold text-[#14284b] break-all">{email}</span>.
                    It expires in 10 minutes.
                  </p>
                </div>

                <form onSubmit={handleOtpSubmit} className="space-y-5">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                      Verification code
                    </label>
                    <div className="flex gap-2 justify-between">
                      {otp.map((digit, i) => (
                        <input
                          key={i}
                          ref={el => { otpRefs.current[i] = el }}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={e => handleOtpChange(i, e.target.value)}
                          onKeyDown={e => handleOtpKeyDown(i, e)}
                          onPaste={i === 0 ? handleOtpPaste : undefined}
                          className="w-full aspect-square text-center text-lg font-bold border border-gray-100 rounded-xl bg-gray-50/50 text-[#14284b] outline-none transition-all duration-200 focus:border-[#14284b]/40 focus:ring-3 focus:ring-[#14284b]/10 focus:bg-white hover:border-gray-200 caret-transparent"
                          style={{ minWidth: 0 }}
                        />
                      ))}
                    </div>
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
                    {loading ? <><Loader2 size={16} className="animate-spin" />Verifying…</> : 'Verify Code'}
                  </button>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => { setStep('email'); setError(''); setOtp(Array(OTP_LENGTH).fill('')) }}
                      className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-[#14284b] transition-colors font-medium"
                    >
                      <ArrowLeft size={12} />
                      Change email
                    </button>

                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={resendCooldown > 0 || loading}
                      className="text-xs font-medium transition-colors disabled:cursor-not-allowed"
                      style={{ color: resendCooldown > 0 ? '#9ca3af' : '#14284b' }}
                    >
                      {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                    </button>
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
