import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { ArrowLeft, ClipboardList, AlertCircle } from 'lucide-react'
import { claimService } from '../../services/claimService'
import { carrierService } from '../../services/carrierService'
import { claimTypeService } from '../../services/claimTypeService'
import { policyService } from '../../services/policyService'
import { extractApiErrors } from '../../lib/apiError'
import type { ClaimPayload } from '../../types/claim'
import type { Carrier } from '../../types/carrier'
import type { ClaimType } from '../../types/claimType'
import type { Policy } from '../../types/policy'
import Field from '../../components/ui/Field'
import {
  formatWithCommas, emptyForm, validateNameField, validateAutoFields, validateHomeFields,
} from './claimFormUtils'

import { inputCls, inputErrCls } from '../../components/ui/inputStyles'

export default function ClaimCreate() {
  const navigate = useNavigate()
  const location = useLocation()
  const backTo = (location.state as { from?: string } | null)?.from ?? '/claims'
  const [form, setForm] = useState<ClaimPayload>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [apiError, setApiError] = useState<string | null>(null)

  const [carriers, setCarriers] = useState<Carrier[]>([])
  const [claimTypes, setClaimTypes] = useState<ClaimType[]>([])
  const [policyTypes, setPolicyTypes] = useState<Policy[]>([])
  const [refDataError, setRefDataError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      carrierService.list({ all: true }),
      claimTypeService.list({ all: true }),
      policyService.list({ all: true }),
    ]).then(([carriersRes, claimTypesRes, policyTypesRes]) => {
      setCarriers(carriersRes.data)
      setClaimTypes(claimTypesRes.data)
      setPolicyTypes(policyTypesRes.data)
    }).catch(() => setRefDataError('Could not load carriers, policies, or claim types. Please refresh the page.'))
  }, [])

  const ic = (field: string) => errors[field] ? inputErrCls : inputCls

  const set = (field: keyof ClaimPayload) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const value = field === 'status' ? Number(e.target.value) : e.target.value
      setForm(f => ({ ...f, [field]: value }))
      setErrors(prev => ({ ...prev, [field]: '' }))
      setApiError(null)
    }

  const selectedClaimTypeTitle = claimTypes.find(ct => ct.id.toString() === form.claim_type_id)?.title?.toLowerCase() ?? ''
  const isOtherClaimType = selectedClaimTypeTitle === 'other'
  const selectedCarrierTitle = carriers.find(c => c.id.toString() === form.carrier_id)?.title?.toLowerCase() ?? ''
  const isOtherCarrier = selectedCarrierTitle === 'other'
  const selectedPolicyTitle = policyTypes.find(pt => pt.id.toString() === form.policy_id)?.title?.toLowerCase() ?? ''
  const isAuto = selectedPolicyTitle.includes('auto')
  const isHome = selectedPolicyTitle.includes('home')
  const isOtherPolicy = selectedPolicyTitle === 'other'

  const validate = () => {
    const errs: Record<string, string> = {}
    if (!form.claim_number.trim()) errs.claim_number = 'Claim number is required.'
    validateNameField(form.agent_name, errs, 'agent_name', 'Agent name')
    validateNameField(form.insured_name, errs, 'insured_name', 'Name of Insured')
    if (!form.policy_number.trim()) errs.policy_number = 'Policy number is required.'
    if (!form.date_of_loss) errs.date_of_loss = 'Date of loss is required.'
    if (!form.carrier_id) errs.carrier_id = 'Carrier is required.'
    if (isOtherCarrier && !form.carrier_other?.trim()) errs.carrier_other = 'Please specify the carrier.'
    if (!form.policy_id) errs.policy_id = 'Policy type is required.'
    if (isOtherPolicy && !form.policy_other?.trim()) errs.policy_other = 'Please specify the policy type.'
    if (!form.date_of_lob) errs.date_of_lob = 'LOB date is required.'
    if (!form.line) errs.line = 'Multi/Mono line is required.'
    if (!form.claim_type_id) errs.claim_type_id = 'Claim type is required.'
    if (isOtherClaimType && !form.claim_type_other?.trim()) errs.claim_type_other = 'Please specify the claim type.'
    if (!form.zip_code.trim()) errs.zip_code = 'Zip code is required.'
    else if (!/^\d+$/.test(form.zip_code)) errs.zip_code = 'Zip code must contain digits only.'
    if (!form.premium.trim()) errs.premium = 'Premium is required.'
    else if (isNaN(Number(form.premium))) errs.premium = 'Premium must be a valid number.'
    if (!form.paid.trim()) errs.paid = 'Paid is required.'
    else if (isNaN(Number(form.paid))) errs.paid = 'Paid must be a valid amount.'
    if (isAuto) validateAutoFields(form, errs)
    if (isHome) validateHomeFields(form, errs)
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!validate()) return

    setSaving(true)
    setApiError(null)
    try {
      await claimService.create({
        ...form,
        claim_number: form.claim_number.trim(),
        agent_name: form.agent_name.trim(),
        insured_name: form.insured_name.trim(),
        policy_number: form.policy_number.trim(),
        claim_type_details: form.claim_type_details.trim(),
        claim_type_other: form.claim_type_other?.trim() ?? '',
        zip_code: form.zip_code.trim(),
        premium: form.premium.trim(),
        paid: form.paid.trim(),
      })
      navigate('/claims')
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
          Back to Claims
        </Link>
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg, #14284b, #1e3a6b)' }}
          >
            <ClipboardList size={16} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#14284b] tracking-tight">Add New Claim</h1>
            <p className="text-xs text-gray-400 mt-0.5">Create a new insurance claim</p>
          </div>
        </div>
      </div>

      {/* Form card */}
      <form onSubmit={handleSubmit}>
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden space-y-0">

          {/* Section: Agent & Insured */}
          <div className="px-6 py-4 border-b border-gray-50">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Agent & Insured</p>
          </div>
          <div className="px-6 py-5 border-b border-gray-50">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Agent Name" required error={errors.agent_name} id="agent_name">
                <input id="agent_name" value={form.agent_name} onChange={set('agent_name')} placeholder="Agent Name" className={ic('agent_name')} />
              </Field>
              <Field label="Name of Insured" required error={errors.insured_name} id="insured_name">
                <input id="insured_name" value={form.insured_name} onChange={set('insured_name')} placeholder="Name of Insured" className={ic('insured_name')} />
              </Field>
              <Field label="Status" required id="status" error={errors.status}>
                <select id="status" value={String(form.status)} onChange={set('status')} className={ic('status')}>
                  <option value="1">Open</option>
                  <option value="0">Closed</option>
                </select>
              </Field>
            </div>
          </div>

          {/* Section: Claim Information */}
          <div className="px-6 py-4 border-b border-gray-50">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Claim Information</p>
          </div>
          <div className="px-6 py-5 border-b border-gray-50">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Claim #" required error={errors.claim_number} id="claim_number">
                <input id="claim_number" value={form.claim_number} onChange={set('claim_number')} placeholder="Claim #" className={ic('claim_number')} />
              </Field>
              <Field label="Date of Loss" required error={errors.date_of_loss} id="date_of_loss">
                <input id="date_of_loss" type="date" value={form.date_of_loss} onChange={set('date_of_loss')} className={ic('date_of_loss')} />
              </Field>
              <Field label="Type of Claim Details" error={errors.claim_type_details} id="claim_type_details">
                <input id="claim_type_details" value={form.claim_type_details} onChange={set('claim_type_details')} placeholder="Type of Claim Details" className={ic('claim_type_details')} />
              </Field>
              <Field label="Type of Claim" required error={errors.claim_type_id} id="claim_type_id">
                <select id="claim_type_id" value={form.claim_type_id} onChange={set('claim_type_id')} className={ic('claim_type_id')}>
                  <option value="">— Select claim type —</option>
                  {claimTypes.map(ct => (
                    <option key={ct.id} value={ct.id.toString()}>{ct.title}</option>
                  ))}
                </select>
              </Field>
              {isOtherClaimType && (
                <Field label="Other" required error={errors.claim_type_other} id="claim_type_other">
                  <input id="claim_type_other" value={form.claim_type_other} onChange={set('claim_type_other')} placeholder="Please specify" className={ic('claim_type_other')} />
                </Field>
              )}
            </div>
          </div>

          {/* Section: Policy Information */}
          <div className="px-6 py-4 border-b border-gray-50">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Policy Information</p>
          </div>
          <div className="px-6 py-5 border-b border-gray-50">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Policy #" required error={errors.policy_number} id="policy_number">
                <input id="policy_number" value={form.policy_number} onChange={set('policy_number')} placeholder="e.g. POL-2024-00456" className={ic('policy_number')} />
              </Field>
              <Field label="Carrier" required error={errors.carrier_id} id="carrier_id">
                <select
                  id="carrier_id"
                  value={form.carrier_id}
                  onChange={e => {
                    setForm(f => ({ ...f, carrier_id: e.target.value, carrier_other: '' }))
                    setErrors(prev => ({ ...prev, carrier_id: '', carrier_other: '' }))
                    setApiError(null)
                  }}
                  className={ic('carrier_id')}
                >
                  <option value="">— Select carrier —</option>
                  {carriers.map(c => (
                    <option key={c.id} value={c.id.toString()}>{c.title}</option>
                  ))}
                </select>
              </Field>
              {isOtherCarrier && (
                <Field label="Other Carrier" required error={errors.carrier_other} id="carrier_other">
                  <input id="carrier_other" value={form.carrier_other ?? ''} onChange={set('carrier_other')} placeholder="Please specify" className={ic('carrier_other')} />
                </Field>
              )}
              <Field label="Multi/Mono Line" required error={errors.line} id="line">
                <select id="line" value={form.line} onChange={set('line')} className={ic('line')}>
                  <option value="">— Select —</option>
                  <option value="Multi">Multi</option>
                  <option value="Mono">Mono</option>
                </select>
              </Field>
              <Field label="LOB Date" required error={errors.date_of_lob} id="date_of_lob">
                <input id="date_of_lob" type="date" value={form.date_of_lob} onChange={set('date_of_lob')} className={ic('date_of_lob')} />
              </Field>
              <Field label="Types of Policy" required error={errors.policy_id} id="policy_id">
                <select
                  id="policy_id"
                  value={form.policy_id}
                  onChange={e => {
                    setForm(f => ({ ...f, policy_id: e.target.value, driver_age: '', telematics: '', home_age: '', roof_age: '', policy_other: '' }))
                    setErrors(prev => ({ ...prev, policy_id: '', driver_age: '', telematics: '', home_age: '', roof_age: '', policy_other: '' }))
                    setApiError(null)
                  }}
                  className={ic('policy_id')}
                >
                  <option value="">— Select policy type —</option>
                  {policyTypes.map(pt => (
                    <option key={pt.id} value={pt.id.toString()}>{pt.title}</option>
                  ))}
                </select>
              </Field>
              {isOtherPolicy && (
                <Field label="Other" required error={errors.policy_other} id="policy_other">
                  <input id="policy_other" value={form.policy_other ?? ''} onChange={set('policy_other')} placeholder="Please specify" className={ic('policy_other')} />
                </Field>
              )}

              {/* Auto fields */}
              {isAuto && (
                <>
                  <Field label="Age of Driver" required error={errors.driver_age} id="driver_age">
                    <input
                      id="driver_age"
                      value={form.driver_age ?? ''}
                      onChange={e => {
                        const val = e.target.value.replace(/\D/g, '')
                        setForm(f => ({ ...f, driver_age: val }))
                        setErrors(prev => ({ ...prev, driver_age: '' }))
                        setApiError(null)
                      }}
                      placeholder="Age of Driver"
                      inputMode="numeric"
                      className={ic('driver_age')}
                    />
                  </Field>
                  <Field label="Telematics" required error={errors.telematics} id="telematics">
                    <select id="telematics" value={form.telematics ?? ''} onChange={set('telematics')} className={ic('telematics')}>
                      <option value="">— Select —</option>
                      <option value="1">Yes</option>
                      <option value="0">No</option>
                    </select>
                  </Field>
                </>
              )}

              {/* Home fields */}
              {isHome && (
                <>
                  <Field label="Age of Home" required error={errors.home_age} id="home_age">
                    <input
                      id="home_age"
                      value={form.home_age ?? ''}
                      onChange={e => {
                        const val = e.target.value.replace(/\D/g, '')
                        setForm(f => ({ ...f, home_age: val }))
                        setErrors(prev => ({ ...prev, home_age: '' }))
                        setApiError(null)
                      }}
                      placeholder="Age of Home"
                      inputMode="numeric"
                      className={ic('home_age')}
                    />
                  </Field>
                  <Field label="Age of Roof" required error={errors.roof_age} id="roof_age">
                    <input
                      id="roof_age"
                      value={form.roof_age ?? ''}
                      onChange={e => {
                        const val = e.target.value.replace(/\D/g, '')
                        setForm(f => ({ ...f, roof_age: val }))
                        setErrors(prev => ({ ...prev, roof_age: '' }))
                        setApiError(null)
                      }}
                      placeholder="Age of Roof"
                      inputMode="numeric"
                      className={ic('roof_age')}
                    />
                  </Field>
                </>
              )}
            </div>
          </div>

          {/* Section: Financial & Location */}
          <div className="px-6 py-4 border-b border-gray-50">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Financial & Location</p>
          </div>
          <div className="px-6 py-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Zip Code" required error={errors.zip_code} id="zip_code">
                <input
                  id="zip_code"
                  value={form.zip_code}
                  onChange={e => {
                    const val = e.target.value.replace(/\D/g, '')
                    setForm(f => ({ ...f, zip_code: val }))
                    setErrors(prev => ({ ...prev, zip_code: '' }))
                    setApiError(null)
                  }}
                  placeholder="Zip Code"
                  inputMode="numeric"
                  maxLength={10}
                  className={ic('zip_code')}
                />
              </Field>
              <Field label="$ Premium" required error={errors.premium} id="premium">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 pointer-events-none">$</span>
                  <input
                    id="premium"
                    value={formatWithCommas(form.premium)}
                    onChange={e => {
                      const val = e.target.value.replace(/[^0-9.]/g, '')
                      setForm(f => ({ ...f, premium: val }))
                      setErrors(prev => ({ ...prev, premium: '' }))
                      setApiError(null)
                    }}
                    placeholder="0.00"
                    inputMode="decimal"
                    className={`${ic('premium')} pl-7`}
                  />
                </div>
              </Field>
              <Field label="$ Paid" required error={errors.paid} id="paid">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 pointer-events-none">$</span>
                  <input
                    id="paid"
                    value={formatWithCommas(form.paid)}
                    onChange={e => {
                      const val = e.target.value.replace(/[^0-9.]/g, '')
                      setForm(f => ({ ...f, paid: val }))
                      setErrors(prev => ({ ...prev, paid: '' }))
                      setApiError(null)
                    }}
                    placeholder="0.00"
                    inputMode="decimal"
                    className={`${ic('paid')} pl-7`}
                  />
                </div>
              </Field>
            </div>
          </div>

          {/* Actions */}
          <div className="px-6 pb-6 space-y-4">
            {refDataError && (
              <div className="flex items-center gap-2.5 bg-amber-50 border border-amber-100 text-amber-700 text-xs px-4 py-3 rounded-xl">
                <AlertCircle size={14} className="shrink-0" />
                {refDataError}
              </div>
            )}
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
                {saving ? 'Creating…' : 'Create Claim'}
              </button>
            </div>
          </div>

        </div>
      </form>
    </div>
  )
}
