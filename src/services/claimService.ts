import api from '../lib/axios'
import type { Claim, ClaimPayload, PaginatedClaims } from '../types/claim'

export interface ListParams {
  page?: number
  per_page?: number
  search?: string
  status?: string
  year?: string
  policy_type?: string
  telematics?: string
  multi_mono_line?: string
  agent_name?: string
  carrier?: string
  lob_date?: string
  claim_type?: string
  zip_code?: string
  age_of_home_min?: string
  age_of_home_max?: string
  age_of_roof_min?: string
  age_of_roof_max?: string
  age_of_driver_min?: string
  age_of_driver_max?: string
  premium_min?: string
  premium_max?: string
  paid_min?: string
  paid_max?: string
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
  all?: boolean
}

export const claimService = {
  list: (params?: ListParams) =>
    api.get('/claims', { params }).then(r => {
      const raw = r.data
      // API returns { claims: { data:[...], total, last_page, ... }, stats:{...} }
      if (raw?.claims) {
        return {
          data: raw.claims.data ?? [],
          total: raw.claims.total ?? 0,
          per_page: raw.claims.per_page ?? 15,
          current_page: raw.claims.current_page ?? 1,
          last_page: raw.claims.last_page ?? 1,
          stats: raw.stats,
        } as PaginatedClaims
      }
      // Fallback: API returns { data:[...], total, last_page, stats:{...} }
      return raw as PaginatedClaims
    }),

  listAll: (params?: ListParams) =>
    api.get('/claims', { params: { ...params, all: true } }).then(r => {
      const d = r.data
      if (Array.isArray(d)) return d as Claim[]
      if (Array.isArray(d?.data)) return d.data as Claim[]
      return [] as Claim[]
    }),

  getById: (id: number) =>
    api.get(`/claims/${id}`).then(r => r.data.claim ?? r.data),

  create: (payload: ClaimPayload) =>
    api.post<{ claim: Claim }>('/claims', payload).then(r => r.data.claim),

  update: (id: number, payload: Partial<ClaimPayload>) =>
    api.put<{ claim: Claim }>(`/claims/${id}`, payload).then(r => r.data.claim),

  remove: (id: number) =>
    api.delete(`/claims/${id}`),

  export: (params?: ListParams) =>
    api.get('/claims/export', { params, responseType: 'blob' }).then(r => r.data as Blob),

}
