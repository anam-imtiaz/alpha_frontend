export interface Policy {
  id: number
  title: string
  description?: string
  status: boolean
  created_at: string
}

export interface PolicyPayload {
  title: string
  description?: string
  status: boolean
}

export interface RefStats {
  total: number
  active: number
  inactive: number
}

export interface PaginatedPolicies {
  data: Policy[]
  total: number
  per_page: number
  current_page: number
  last_page: number
  stats?: RefStats
}
