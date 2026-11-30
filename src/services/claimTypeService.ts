import api from '../lib/axios'
import { getCached, setCached, bustCache } from '../lib/refCache'
import type { ClaimType, ClaimTypePayload, PaginatedClaimTypes } from '../types/claimType'

interface ListParams {
  page?: number
  per_page?: number
  search?: string
  status?: string
  sort_by?: string
  sort_dir?: string
  all?: boolean
}

const ALL_KEY = 'claimTypes:all'

export const claimTypeService = {
  list: (params?: ListParams): Promise<PaginatedClaimTypes> => {
    if (params?.all) {
      const hit = getCached<PaginatedClaimTypes>(ALL_KEY)
      if (hit) return Promise.resolve(hit)
    }
    return api.get('/claim-types', { params }).then(r => {
      const raw = r.data
      if (Array.isArray(raw)) {
        const data = { data: raw } as PaginatedClaimTypes
        if (params?.all) setCached(ALL_KEY, data)
        return data
      }
      // API returns { stats: {...}, data: { data:[...], total, last_page, ... } }
      if (raw?.data && !Array.isArray(raw.data) && Array.isArray(raw.data.data)) {
        const result: PaginatedClaimTypes = {
          data: raw.data.data,
          total: raw.data.total ?? 0,
          per_page: raw.data.per_page ?? 15,
          current_page: raw.data.current_page ?? 1,
          last_page: raw.data.last_page ?? 1,
          stats: raw.stats,
        }
        if (params?.all) setCached(ALL_KEY, result)
        return result
      }
      if (params?.all) setCached(ALL_KEY, raw)
      return raw as PaginatedClaimTypes
    })
  },

  getById: (id: number) =>
    api.get(`/claim-types/${id}`).then(r => r.data.claim_type ?? r.data),

  create: (payload: ClaimTypePayload) =>
    api.post<{ claim_type: ClaimType }>('/claim-types', payload).then(r => {
      bustCache(ALL_KEY)
      return r.data.claim_type
    }),

  update: (id: number, payload: Partial<ClaimTypePayload>) =>
    api.put<{ claim_type: ClaimType }>(`/claim-types/${id}`, payload).then(r => {
      bustCache(ALL_KEY)
      return r.data.claim_type
    }),

  remove: (id: number) =>
    api.delete(`/claim-types/${id}`).then(r => { bustCache(ALL_KEY); return r }),

  export: (params?: { search?: string; status?: string }) =>
    api.get('/claim-types/export', { params, responseType: 'blob' }).then(r => r.data as Blob),
}
