export interface Carrier {
  id: number
  title: string
  sort_order: number | null
  status: boolean
  created_at: string
}

export interface CarrierPayload {
  title: string
  sort_order: string
  status: boolean
}

export interface RefStats {
  total: number
  active: number
  inactive: number
}

export interface PaginatedCarriers {
  data: Carrier[]
  total: number
  per_page: number
  current_page: number
  last_page: number
  stats?: RefStats
}
