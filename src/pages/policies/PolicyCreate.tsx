import { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { ArrowLeft, FilePlus, AlertCircle } from 'lucide-react'
import { policyService } from '../../services/policyService'
import { extractApiErrors } from '../../lib/apiError'
import type { PolicyPayload } from '../../types/policy'
import Field from '../../components/ui/Field'
import { inputCls, inputErrCls } from '../../components/ui/inputStyles'


const emptyForm: PolicyPayload = { title: '', status: true }

export default function PolicyCreate() {
  const navigate = useNavigate()
  const location = useLocation()
  const backTo = (location.state as { from?: string } | null)?.from ?? '/policies'
  const [form, setForm] = useState<PolicyPayload>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [apiError, setApiError] = useState<string | null>(null)

  const validate = () => {
    const errs: Record<string, string> = {}
    if (!form.title.trim()) errs.title = 'Policy title is required.'
    else if (/[^a-zA-Z0-9 ._-]/.test(form.title)) errs.title = 'Title must not contain special characters.'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setSaving(true)
    setApiError(null)
    try {
      await policyService.create({ ...form, title: form.title.trim() })
      navigate('/policies')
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
          Back to Policies
        </Link>
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg, #14284b, #1e3a6b)' }}
          >
            <FilePlus size={16} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#14284b] tracking-tight">Add New Policy</h1>
            <p className="text-xs text-gray-400 mt-0.5">Create a new system policy</p>
          </div>
        </div>
      </div>

      {/* Form card */}
      <form onSubmit={handleSubmit}>
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">

          <div className="px-6 py-4 border-b border-gray-50">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Policy Details</p>
          </div>
          <div className="px-6 py-5 space-y-4">
            <Field label="Title" required error={errors.title}>
              <input
                value={form.title}
                onChange={e => { setForm(f => ({ ...f, title: e.target.value })); setErrors(p => ({ ...p, title: '' })); setApiError(null) }}
                placeholder="Title"
                className={errors.title ? inputErrCls : inputCls}
              />
            </Field>
            <Field label="Status" required>
              <select
                value={form.status ? '1' : '0'}
                onChange={e => setForm(f => ({ ...f, status: e.target.value === '1' }))}
                className={inputCls}
              >
                <option value="1">Active</option>
                <option value="0">Inactive</option>
              </select>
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
                {saving ? 'Creating…' : 'Create Policy'}
              </button>
            </div>
          </div>

        </div>
      </form>
    </div>
  )
}
