export interface Claim {
  id: number
  claim_number: string
  agent_name: string
  insured_name: string
  policy_number: string
  date_of_loss: string
  carrier: string
  policy_type: string
  lob_date: string
  multi_mono_line: string
  claim_type: string
  type_of_claim_details: string
  zip_code: string
  premium: string
  paid: string
  status: number
  created_at: string
  age_of_driver?: string
  telematics?: string
  age_of_home?: string
  age_of_roof?: string
  other_carrier?: string
  other_policy_type?: string
}

export interface ClaimPayload {
  claim_number: string
  agent_name: string
  insured_name: string
  policy_number: string
  date_of_loss: string
  claim_type_details: string
  carrier_id: string
  policy_id: string
  date_of_lob: string
  line: string
  claim_type_id: string
  claim_type_other: string
  zip_code: string
  premium: string
  paid: string
  status: number
  driver_age?: string
  telematics?: string
  home_age?: string
  roof_age?: string
  carrier_other?: string
  policy_other?: string
}

export interface ClaimStats {
  total_claims: number
  open_claims: number
  closed_claims: number
  total_paid: number
  avg_claim: number
}

export interface PaginatedClaims {
  data: Claim[]
  total: number
  per_page: number
  current_page: number
  last_page: number
  stats?: ClaimStats
}
