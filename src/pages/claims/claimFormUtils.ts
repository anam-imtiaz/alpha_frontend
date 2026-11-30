import type { ClaimPayload } from '../../types/claim'

export function formatWithCommas(raw: string): string {
  if (!raw) return ''
  const [integer, decimal] = raw.split('.')
  return decimal !== undefined
    ? integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + decimal
    : integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

export const emptyForm: ClaimPayload = {
  claim_number: '', agent_name: '', insured_name: '', policy_number: '',
  date_of_loss: '', claim_type_details: '', carrier_id: '', policy_id: '', date_of_lob: '',
  line: '', claim_type_id: '', claim_type_other: '',
  zip_code: '', premium: '', paid: '', status: 1,
  driver_age: '', telematics: '', home_age: '', roof_age: '',
  carrier_other: '', policy_other: '',
}

export const nameSpecialCharRe = /[^\p{L}\p{M}0-9 '.-]/u

export function validateNameField(val: string, errs: Record<string, string>, key: string, label: string) {
  if (!val.trim()) errs[key] = `${label} is required.`
  else if (nameSpecialCharRe.test(val)) errs[key] = `${label} must not contain special characters.`
}

export function validateAutoFields(form: ClaimPayload, errs: Record<string, string>) {
  if (!form.driver_age?.trim()) errs.driver_age = 'Age of Driver is required.'
  else if (!/^\d+$/.test(form.driver_age)) errs.driver_age = 'Age of Driver must be numeric.'
  if (!form.telematics) errs.telematics = 'Telematics is required.'
}

export function validateHomeFields(form: ClaimPayload, errs: Record<string, string>) {
  if (!form.home_age?.trim()) errs.home_age = 'Age of Home is required.'
  else if (!/^\d+$/.test(form.home_age)) errs.home_age = 'Age of Home must be numeric.'
  if (!form.roof_age?.trim()) errs.roof_age = 'Age of Roof is required.'
  else if (!/^\d+$/.test(form.roof_age)) errs.roof_age = 'Age of Roof must be numeric.'
}
