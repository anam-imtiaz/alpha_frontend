export interface AgentSummary {
  agent_name: string
  total: number
  open: number
  closed: number
  total_premium: number
  total_paid: number
}

export interface PaginatedAgents {
  data: AgentSummary[]
  total: number
  per_page: number
  current_page: number
  last_page: number
}
