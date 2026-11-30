import api from '../lib/axios'
import type { PaginatedAgents } from '../types/agent'

export interface AgentListParams {
  page?: number
  per_page?: number
  search?: string
}

export const agentService = {
  list: (params?: AgentListParams) =>
    api.get<PaginatedAgents>('/agents', { params }).then(r => r.data),
}
