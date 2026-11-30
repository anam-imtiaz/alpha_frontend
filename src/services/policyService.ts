import api from '../lib/axios'
import { getCached, setCached, bustCache } from '../lib/refCache'
import type { Policy, PolicyPayload, PaginatedPolicies } from '../types/policy'

interface ListParams {
  page?: number
  per_page?: number
  search?: string
  status?: string
  sort_by?: string
  sort_dir?: string
  all?: boolean
}

const ALL_KEY = 'policies:all'

export const policyService = {
  list: (params?: ListParams): Promise<PaginatedPolicies> => {
    if (params?.all) {
      const hit = getCached<PaginatedPolicies>(ALL_KEY)
      if (hit) return Promise.resolve(hit)
    }
    return api.get('/policies', { params }).then(r => {
      const raw = r.data
      if (Array.isArray(raw)) {
        const data = { data: raw } as PaginatedPolicies
        if (params?.all) setCached(ALL_KEY, data)
        return data
      }
      // API returns { stats: {...}, data: { data:[...], total, last_page, ... } }
      if (raw?.data && !Array.isArray(raw.data) && Array.isArray(raw.data.data)) {
        const result: PaginatedPolicies = {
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
      return raw as PaginatedPolicies
    })
  },

  getById: (id: number) =>
    api.get(`/policies/${id}`).then(r => r.data.policy ?? r.data),

  create: (payload: PolicyPayload) =>
    api.post<{ policy: Policy }>('/policies', payload).then(r => {
      bustCache(ALL_KEY)
      return r.data.policy
    }),

  update: (id: number, payload: Partial<PolicyPayload>) =>
    api.put<{ policy: Policy }>(`/policies/${id}`, payload).then(r => {
      bustCache(ALL_KEY)
      return r.data.policy
    }),

  remove: (id: number) =>
    api.delete(`/policies/${id}`).then(r => { bustCache(ALL_KEY); return r }),

  export: (params?: { search?: string; status?: string }) =>
    api.get('/policies/export', { params, responseType: 'blob' }).then(r => r.data as Blob),
}
