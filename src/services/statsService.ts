import api from '../lib/axios'

export interface ClaimSummary {
  total_claims: number
  avg_claim_amount: number | null
  total_claim_amount: number
  carrier_totals: Record<string, number>
}

export interface YearStat {
  year: number
  avg_claim_amount: number
  total_claim_amount: number
  carrier_totals: Record<string, number>
}

export interface MonthStat {
  month: number
  total_claim_amount: number
}

export interface AgentStat {
  agent_name: string
  years: YearStat[]
}

export interface AgentYearRow extends YearStat {
  agent_name: string
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function openBlob(blob: Blob) {
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank', 'noopener,noreferrer')
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export const statsService = {
  claimSummary: (params?: Record<string, string>) =>
    api.get<{ data: Record<string, unknown> }>('/stats/claim-summary', { params }).then(r => {
      const raw = r.data.data as Record<string, unknown>
      return {
        total_claims:       raw.total_claims       as number,
        avg_claim_amount:   raw.avg_claim_amount   as number | null,
        total_claim_amount: raw.total_claim_amount as number,
        carrier_totals:     (raw.carrier_totals as Record<string, number>) ?? {},
      } satisfies ClaimSummary
    }),

  claimsByMonth: (params?: Record<string, string>) =>
    api.get<{ data: MonthStat[] }>('/stats/claims-by-month', { params })
      .then(r => (r.data?.data ?? []) as MonthStat[]),

  carrierByAgent: (params?: Record<string, string>) =>
    api.get('/stats/carrier-by-agent', { params })
      .then(r => {
        const raw: AgentStat[] = Array.isArray(r.data) ? r.data : (r.data?.data ?? [])
        return raw.map(agent => ({
          agent_name: agent.agent_name,
          years: (agent.years ?? []).map((y: YearStat) => ({
            year:               y.year,
            avg_claim_amount:   y.avg_claim_amount,
            total_claim_amount: y.total_claim_amount,
            carrier_totals:     ((y as unknown as Record<string, unknown>)['carrier_totals'] as Record<string, number>) ?? {},
          })),
        })) as AgentStat[]
      }),

  exportExcel: (params?: Record<string, string>) =>
    api.get('/stats/carrier-by-agent/export/excel', { params, responseType: 'blob' })
      .then(r => downloadBlob(r.data as Blob, 'dashboard-report.xlsx')),

  exportPdf: (params?: Record<string, string>) =>
    api.get('/stats/carrier-by-agent/export/pdf', { params, responseType: 'blob' })
      .then(r => openBlob(r.data as Blob)),
}
