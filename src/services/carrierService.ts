import api from '../lib/axios'
import { getCached, setCached, bustCache } from '../lib/refCache'
import type { Carrier, CarrierPayload, PaginatedCarriers } from '../types/carrier'

interface ListParams {
  page?: number
  per_page?: number
  search?: string
  status?: string
  sort_by?: string
  sort_dir?: string
  all?: boolean
}

const ALL_KEY = 'carriers:all'

export const carrierService = {
  list: (params?: ListParams): Promise<PaginatedCarriers> => {
    if (params?.all) {
      const hit = getCached<PaginatedCarriers>(ALL_KEY)
      if (hit) return Promise.resolve(hit)
    }
    return api.get('/carriers', { params }).then(r => {
      const raw = r.data
      if (Array.isArray(raw)) {
        const data = { data: raw } as PaginatedCarriers
        if (params?.all) setCached(ALL_KEY, data)
        return data
      }
      // API returns { stats: {...}, data: { data:[...], total, last_page, ... } }
      if (raw?.data && !Array.isArray(raw.data) && Array.isArray(raw.data.data)) {
        const result: PaginatedCarriers = {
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
      return raw as PaginatedCarriers
    })
  },

  getById: (id: number) =>
    api.get(`/carriers/${id}`).then(r => r.data.carrier ?? r.data),

  create: (payload: CarrierPayload) =>
    api.post<{ carrier: Carrier }>('/carriers', payload).then(r => {
      bustCache(ALL_KEY)
      return r.data.carrier
    }),

  update: (id: number, payload: Partial<CarrierPayload>) =>
    api.put<{ carrier: Carrier }>(`/carriers/${id}`, payload).then(r => {
      bustCache(ALL_KEY)
      return r.data.carrier
    }),

  remove: (id: number) =>
    api.delete(`/carriers/${id}`).then(r => { bustCache(ALL_KEY); return r }),

  export: (params?: { search?: string; status?: string }) =>
    api.get('/carriers/export', { params, responseType: 'blob' }).then(r => r.data as Blob),
}
