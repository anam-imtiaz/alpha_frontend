import { useState, useEffect } from 'react'
import { UserCircle, KeyRound, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import api from '../../lib/axios'
import PasswordStrengthMeter, { passwordMeetsRequirements } from '../../components/PasswordStrengthMeter'
import { extractApiErrors } from '../../lib/apiError'
import { EMAIL_RE } from '../../lib/validation'
import Field from '../../components/ui/Field'
import { inputCls } from '../../components/ui/inputStyles'


function Alert({ type, message }: { type: 'error' | 'success'; message: string }) {
  const isError = type === 'error'
  return (
    <div className={`flex items-center gap-2.5 text-xs px-4 py-3 rounded-xl border ${
      isError ? 'bg-red-50 border-red-100 text-red-500' : 'bg-emerald-50 border-emerald-100 text-emerald-600'
    }`}>
      {isError ? <AlertCircle size={14} className="shrink-0" /> : <CheckCircle2 size={14} className="shrink-0" />}
      {message}
    </div>
  )
}

export default function Profile() {
  const { user, updateUser } = useAuth()

  const [info, setInfo] = useState({ first_name: '', last_name: '', email: user?.email ?? '' })
  const [loadingInfo, setLoadingInfo] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [infoSaving, setInfoSaving] = useState(false)
  const [infoFeedback, setInfoFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(null)

  useEffect(() => {
    let active = true
    api.get('/me')
      .then(({ data }) => {
        if (!active) return
        const p = data.user ?? data
        const nameParts = (p.name ?? '').split(' ')
        setInfo({
          first_name: p.first_name ?? nameParts[0] ?? '',
          last_name: p.last_name ?? nameParts.slice(1).join(' ') ?? '',
          email: p.email ?? '',
        })
      })
      .catch(() => { if (active) setLoadError('Could not load your profile from the server. Save is disabled to prevent overwriting data — please refresh.') })
      .finally(() => { if (active) setLoadingInfo(false) })
    return () => { active = false }
  }, [])

  const [pw, setPw] = useState({ current_password: '', password: '', password_confirmation: '' })
  const [pwSaving, setPwSaving] = useState(false)
  const [pwFeedback, setPwFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(null)

  const handleInfoSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!info.first_name.trim()) { setInfoFeedback({ type: 'error', message: 'First name is required.' }); return }
    if (!info.email.trim()) { setInfoFeedback({ type: 'error', message: 'Email address is required.' }); return }
    if (!EMAIL_RE.test(info.email)) { setInfoFeedback({ type: 'error', message: 'Please enter a valid email address.' }); return }

    setInfoSaving(true)
    setInfoFeedback(null)
    const fullName = `${info.first_name} ${info.last_name}`.trim()
    try {
      await api.put('/profile', { first_name: info.first_name, last_name: info.last_name, email: info.email })
      updateUser({ name: fullName, email: info.email })
      setInfoFeedback({ type: 'success', message: 'Profile updated successfully.' })
    } catch (err: unknown) {
      const { fieldErrors, message } = extractApiErrors(err, 'Failed to update profile. Please try again.')
      setInfoFeedback({
        type: 'error',
        message: fieldErrors ? Object.values(fieldErrors).join(' ') : message,
      })
    } finally {
      setInfoSaving(false)
    }
  }

  const handlePwSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pw.current_password) { setPwFeedback({ type: 'error', message: 'Current password is required.' }); return }
    if (!pw.password) { setPwFeedback({ type: 'error', message: 'New password is required.' }); return }
    if (!passwordMeetsRequirements(pw.password)) { setPwFeedback({ type: 'error', message: 'Password does not meet the requirements below.' }); return }
    if (pw.password !== pw.password_confirmation) { setPwFeedback({ type: 'error', message: 'Passwords do not match.' }); return }

    setPwSaving(true)
    setPwFeedback(null)
    try {
      await api.put('/profile/password', {
        current_password: pw.current_password,
        password: pw.password,
        password_confirmation: pw.password_confirmation,
      })
      setPw({ current_password: '', password: '', password_confirmation: '' })
      setPwFeedback({ type: 'success', message: 'Password changed successfully.' })
    } catch (err: unknown) {
      const { fieldErrors, message } = extractApiErrors(err, 'Failed to change password. Please try again.')
      setPwFeedback({
        type: 'error',
        message: fieldErrors ? Object.values(fieldErrors).join(' ') : message,
      })
    } finally {
      setPwSaving(false)
    }
  }

  const displayName = `${info.first_name} ${info.last_name}`.trim() || user?.name || 'User'
  const displayEmail = info.email || user?.email || ''
  const initials = displayName
    .split(' ')
    .map((w: string) => w[0] ?? '')
    .filter(Boolean)
    .join('')
    .toUpperCase()
    .slice(0, 2) || '?'

  return (
    <div className="space-y-6">

      {/* Profile hero */}
      <div className="bg-white rounded-2xl border border-gray-100 px-6 py-6 flex items-center gap-5">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold text-white shrink-0 select-none"
          style={{ background: 'linear-gradient(135deg, #14284b, #1e3a6b)' }}
        >
          {initials}
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#14284b] leading-tight">{displayName}</h2>
          <p className="text-sm text-gray-400 mt-0.5">{displayEmail}</p>
          {user?.role && (
            <span className="inline-block mt-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#e8edf5] text-[#14284b]">
              {user.role}
            </span>
          )}
        </div>
      </div>

      {/* Personal Information + Change Password side by side */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

      <form onSubmit={handleInfoSubmit}>
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden h-full flex flex-col">
          <div className="flex items-center gap-2.5 px-6 py-4 border-b border-gray-50">
            <UserCircle size={15} className="text-[#14284b]" />
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Personal Information</p>
          </div>
          {loadingInfo ? (
            <div className="flex-1 flex items-center justify-center py-12">
              <Loader2 size={22} className="animate-spin text-[#14284b]" />
            </div>
          ) : (
            <>
              <div className="px-6 py-5 space-y-4">
                {loadError && <Alert type="error" message={loadError} />}
                <div className="grid grid-cols-2 gap-4">
                  <Field label="First Name" required>
                    <input
                      value={info.first_name}
                      onChange={e => { setInfo(v => ({ ...v, first_name: e.target.value })); setInfoFeedback(null) }}
                      placeholder="Jane"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Last Name">
                    <input
                      value={info.last_name}
                      onChange={e => { setInfo(v => ({ ...v, last_name: e.target.value })); setInfoFeedback(null) }}
                      placeholder="Smith"
                      className={inputCls}
                    />
                  </Field>
                </div>
                <Field label="Email Address" required>
                  <input
                    type="email"
                    value={info.email}
                    onChange={e => { setInfo(v => ({ ...v, email: e.target.value })); setInfoFeedback(null) }}
                    placeholder="jane@example.com"
                    className={inputCls}
                  />
                </Field>
                {user?.role && (
                  <Field label="Role">
                    <input value={user.role} disabled className={`${inputCls} bg-gray-50 text-gray-400 cursor-not-allowed`} />
                  </Field>
                )}
              </div>
              <div className="px-6 pb-6 space-y-3 mt-auto">
                {infoFeedback && <Alert type={infoFeedback.type} message={infoFeedback.message} />}
                <button
                  type="submit"
                  disabled={infoSaving || !!loadError}
                  className="w-full py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-60 transition-all active:scale-[0.98]"
                  style={{ background: 'linear-gradient(135deg, #14284b, #1e3a6b)' }}
                >
                  {infoSaving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </>
          )}
        </div>
      </form>

      {/* Change Password */}
      <form onSubmit={handlePwSubmit}>
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden h-full flex flex-col">
          <div className="flex items-center gap-2.5 px-6 py-4 border-b border-gray-50">
            <KeyRound size={15} className="text-[#14284b]" />
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Change Password</p>
          </div>
          <div className="px-6 py-5 space-y-4">
            <Field label="Current Password" required>
              <input
                type="password"
                value={pw.current_password}
                onChange={e => { setPw(v => ({ ...v, current_password: e.target.value })); setPwFeedback(null) }}
                placeholder="••••••••"
                className={inputCls}
                autoComplete="current-password"
              />
            </Field>
            <Field label="New Password" required>
              <input
                type="password"
                value={pw.password}
                onChange={e => { setPw(v => ({ ...v, password: e.target.value })); setPwFeedback(null) }}
                placeholder="••••••••"
                className={inputCls}
                autoComplete="new-password"
              />
              <PasswordStrengthMeter password={pw.password} />
            </Field>
            <Field label="Confirm Password" required>
              <input
                type="password"
                value={pw.password_confirmation}
                onChange={e => { setPw(v => ({ ...v, password_confirmation: e.target.value })); setPwFeedback(null) }}
                placeholder="••••••••"
                className={inputCls}
                autoComplete="new-password"
              />
              {pw.password_confirmation && (
                <p
                  className="text-[10px] mt-1 font-medium"
                  style={{ color: pw.password === pw.password_confirmation ? '#22c55e' : '#ef4444' }}
                >
                  {pw.password === pw.password_confirmation ? 'Passwords match' : 'Passwords do not match'}
                </p>
              )}
            </Field>
          </div>
          <div className="px-6 pb-6 space-y-3 mt-auto">
            {pwFeedback && <Alert type={pwFeedback.type} message={pwFeedback.message} />}
            <button
              type="submit"
              disabled={pwSaving}
              className="w-full py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-60 transition-all active:scale-[0.98]"
              style={{ background: 'linear-gradient(135deg, #14284b, #1e3a6b)' }}
            >
              {pwSaving ? 'Updating…' : 'Update Password'}
            </button>
          </div>
        </div>
      </form>

      </div>

    </div>
  )
}
