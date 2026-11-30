import { useState, useEffect } from 'react'
import { useNavigate, useParams, useLocation, Link } from 'react-router-dom'
import { ArrowLeft, UserCog, AlertCircle, Loader2 } from 'lucide-react'
import { userService } from '../../services/userService'
import { extractApiErrors } from '../../lib/apiError'
import type { UserPayload } from '../../types/user'
import PasswordStrengthMeter, { passwordMeetsRequirements } from '../../components/PasswordStrengthMeter'
import { EMAIL_RE } from '../../lib/validation'
import Field from '../../components/ui/Field'
import { inputCls, inputErrCls } from '../../components/ui/inputStyles'


export default function UserEdit() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const backTo = (location.state as { from?: string } | null)?.from ?? '/users'

  const [form, setForm] = useState<UserPayload>({
    first_name: '', last_name: '', username: '', email: '',
    password: '', password_confirmation: '', status: true,
  })
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [apiError, setApiError] = useState<string | null>(null)

  const ic = (field: string) => errors[field] ? inputErrCls : inputCls

  useEffect(() => {
    if (!id) { setLoadError('Invalid user ID.'); setLoading(false); return }
    userService.getById(Number(id))
      .then(user => {
        setForm({
          first_name: user.first_name, last_name: user.last_name,
          username: user.username, email: user.email,
          password: '', password_confirmation: '', status: user.status,
        })
      })
      .catch(() => setLoadError('Failed to load user. They may have been deleted.'))
      .finally(() => setLoading(false))
  }, [id])

  const set = (field: keyof UserPayload) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = field === 'status' ? e.target.value === '1' : e.target.value
    setForm(f => ({ ...f, [field]: value }))
    setErrors(prev => ({ ...prev, [field]: '' }))
    setApiError(null)
  }

  const validate = () => {
    const errs: Record<string, string> = {}
    if (!form.first_name.trim()) errs.first_name = 'First name is required.'
    if (!form.last_name.trim()) errs.last_name = 'Last name is required.'
    if (!form.username.trim()) errs.username = 'Username is required.'
    else if (!/^[a-zA-Z0-9._-]+$/.test(form.username)) errs.username = 'Username can only contain letters, numbers, dots, hyphens, and underscores.'
    if (!form.email.trim()) errs.email = 'Email address is required.'
    else if (!EMAIL_RE.test(form.email)) errs.email = 'Enter a valid email address.'
    if (form.password) {
      if (!passwordMeetsRequirements(form.password)) errs.password = 'Password does not meet the requirements.'
      if (!form.password_confirmation) errs.password_confirmation = 'Please confirm the new password.'
      else if (form.password !== form.password_confirmation) errs.password_confirmation = 'Passwords do not match.'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setSaving(true)
    setApiError(null)
    try {
      const payload: Partial<UserPayload> = {
        first_name: form.first_name, last_name: form.last_name,
        username: form.username, email: form.email, status: form.status,
      }
      if (form.password?.trim()) {
        payload.password = form.password
        payload.password_confirmation = form.password_confirmation
      }
      await userService.update(Number(id), payload)
      navigate('/users')
    } catch (err: unknown) {
      const { fieldErrors, message } = extractApiErrors(err)
      if (fieldErrors) setErrors(fieldErrors)
      else setApiError(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div>
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-[#14284b] transition-colors font-medium mb-3"
        >
          <ArrowLeft size={13} />
          Back to Users
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg, #14284b, #1e3a6b)' }}>
            <UserCog size={16} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#14284b] tracking-tight">Edit User</h1>
            <p className="text-xs text-gray-400 mt-0.5">Update user account details</p>
          </div>
        </div>
      </div>

      {loading && (
        <div className="bg-white rounded-2xl border border-gray-100 flex items-center justify-center py-16">
          <Loader2 size={24} className="animate-spin text-[#14284b]" />
        </div>
      )}

      {!loading && loadError && (
        <div className="bg-white rounded-2xl border border-gray-100 px-6 py-10 flex flex-col items-center text-center gap-3">
          <AlertCircle size={28} className="text-red-400" />
          <p className="text-sm text-gray-500">{loadError}</p>
          <Link to={backTo} className="text-xs font-semibold text-[#14284b] hover:opacity-70 transition-opacity">
            Back to Users
          </Link>
        </div>
      )}

      {!loading && !loadError && (
        <form onSubmit={handleSubmit}>
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">

            {/* Section: Personal Info */}
            <div className="px-6 py-4 border-b border-gray-50">
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Personal Information</p>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Field label="First Name" required error={errors.first_name}>
                  <input value={form.first_name} onChange={set('first_name')} placeholder="Jane" className={ic('first_name')} />
                </Field>
                <Field label="Last Name" required error={errors.last_name}>
                  <input value={form.last_name} onChange={set('last_name')} placeholder="Smith" className={ic('last_name')} />
                </Field>
              </div>
            </div>

            {/* Section: Account Info */}
            <div className="px-6 py-4 border-t border-b border-gray-50">
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Account Information</p>
            </div>
            <div className="px-6 py-5 space-y-4">
              <Field label="Username" required error={errors.username}>
                <input value={form.username} onChange={set('username')} placeholder="janesmith" className={ic('username')} autoComplete="off" />
              </Field>
              <Field label="Email Address" required error={errors.email}>
                <input type="email" value={form.email} onChange={set('email')} placeholder="jane@example.com" className={ic('email')} />
              </Field>
              <Field label="Status" required>
                <select value={form.status ? '1' : '0'} onChange={set('status')} className={inputCls}>
                  <option value="1">Active</option>
                  <option value="0">Inactive</option>
                </select>
              </Field>
            </div>

            {/* Section: Password */}
            <div className="px-6 py-4 border-t border-b border-gray-50">
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Change Password</p>
            </div>
            <div className="px-6 py-5 space-y-4">
              <Field label="New Password" hint="Leave blank to keep current" error={errors.password}>
                <input type="password" value={form.password ?? ''} onChange={set('password')} placeholder="••••••••" className={ic('password')} autoComplete="new-password" />
                <PasswordStrengthMeter password={form.password ?? ''} />
              </Field>
              <Field label="Confirm Password" error={errors.password_confirmation}>
                <input type="password" value={form.password_confirmation ?? ''} onChange={set('password_confirmation')} placeholder="••••••••" className={ic('password_confirmation')} autoComplete="new-password" />
                {form.password_confirmation && (
                  <p className="text-[10px] mt-1 font-medium" style={{ color: form.password === form.password_confirmation ? '#22c55e' : '#ef4444' }}>
                    {form.password === form.password_confirmation ? 'Passwords match' : 'Passwords do not match'}
                  </p>
                )}
              </Field>
            </div>

            {/* Actions */}
            <div className="px-6 pb-6 space-y-4">
              {apiError && (
                <div className="flex items-center gap-2.5 bg-red-50 border border-red-100 text-red-500 text-xs px-4 py-3 rounded-xl">
                  <AlertCircle size={14} className="shrink-0" />
                  {apiError}
                </div>
              )}
              <div className="flex gap-3">
                <Link
                  to={backTo}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-all text-center"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-60 transition-all active:scale-[0.98]"
                  style={{ background: 'linear-gradient(135deg, #14284b, #1e3a6b)' }}
                >
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </div>

          </div>
        </form>
      )}

    </div>
  )
}
