export interface ClaimType {
  id: number
  title: string
  status: boolean
  created_at: string
}

export interface ClaimTypePayload {
  title: string
  status: boolean
}

export interface RefStats {
  total: number
  active: number
  inactive: number
}

export interface PaginatedClaimTypes {
  data: ClaimType[]
  total: number
  per_page: number
  current_page: number
  last_page: number
  stats?: RefStats
}
