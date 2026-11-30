import api from '../lib/axios'
import type { User, UserPayload, PaginatedUsers } from '../types/user'

interface ListParams {
  page?: number
  per_page?: number
  search?: string
  status?: string
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
}

export const userService = {
  list: (params?: ListParams) =>
    api.get<PaginatedUsers>('/users', { params }).then(r => r.data),

  getById: (id: number) =>
    api.get(`/users/${id}`).then(r => r.data.user ?? r.data),

  create: (payload: UserPayload) =>
    api.post<{ user: User }>('/users', payload).then(r => r.data.user),

  update: (id: number, payload: Partial<UserPayload>) =>
    api.put<{ user: User }>(`/users/${id}`, payload).then(r => r.data.user),

  remove: (id: number) =>
    api.delete(`/users/${id}`),

  export: (params?: { search?: string; status?: string }) =>
    api.get('/users/export', { params, responseType: 'blob' }).then(r => r.data as Blob),

  stats: () =>
    Promise.all([
      api.get<PaginatedUsers>('/users', { params: { per_page: 1 } }).then(r => r.data.total),
      api.get<PaginatedUsers>('/users', { params: { per_page: 1, status: '1' } }).then(r => r.data.total),
      api.get<PaginatedUsers>('/users', { params: { per_page: 1, status: '0' } }).then(r => r.data.total),
    ]).then(([total, active, inactive]) => ({ total, active, inactive })),
}
