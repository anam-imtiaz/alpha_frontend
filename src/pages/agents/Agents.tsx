import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users2, Search, Eye, ChevronLeft, ChevronRight } from 'lucide-react'
import { agentService } from '../../services/agentService'
import type { AgentSummary } from '../../types/agent'
import { buildPageButtons } from '../../lib/pagination'

const PAGE_SIZE = 10

export default function AgentsPage() {
  const navigate = useNavigate()
  const [agents, setAgents] = useState<AgentSummary[]>([])
  const [total, setTotal] = useState(0)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    if (search === searchInput) return
    const t = setTimeout(() => { setSearch(searchInput); setPage(1) }, 400)
    return () => clearTimeout(t)
  }, [searchInput, search])

  useEffect(() => {
    let active = true
    setLoading(true)
    setLoadError(null)
    agentService.list({ page, per_page: PAGE_SIZE, search: search || undefined })
      .then(res => {
        if (!active) return
        setAgents(res.data)
        setTotal(res.total)
        setLastPage(res.last_page)
      })
      .catch(() => { if (active) setLoadError('Failed to load agent data. Please refresh.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [page, search])

  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const to = Math.min(page * PAGE_SIZE, total)

  const fmt$ = (n: number) =>
    n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 })

  return (
    <div className="space-y-6">

      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#14284b] tracking-tight">Agents</h1>
          <p className="text-xs text-gray-400 mt-0.5">Agent performance overview from claims data</p>
        </div>
      </div>

      {/* Table card */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-md transition-shadow duration-200">

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 px-6 py-4 border-b border-gray-50">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder="Search by agent name…"
              className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-[#14284b]/30 focus:outline-none focus:ring-2 focus:ring-[#14284b]/20 focus:border-[#14284b]/40 placeholder:text-gray-400 text-gray-700"
            />
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-6 h-6 border-2 border-[#14284b]/20 border-t-[#14284b] rounded-full animate-spin" />
          </div>
        ) : loadError ? (
          <div className="flex items-center justify-center py-16 text-sm text-gray-400">{loadError}</div>
        ) : agents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <Users2 size={32} className="mb-3 text-gray-200" />
            <p className="text-sm">No agents found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead>
                <tr className="bg-gray-50/80">
                  <th scope="col" className="text-left px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">Agent Name</th>
                  <th scope="col" className="text-left px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">Total Claims</th>
                  <th scope="col" className="text-left px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">Open</th>
                  <th scope="col" className="text-left px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">Closed</th>
                  <th scope="col" className="text-left px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">Total Premium</th>
                  <th scope="col" className="text-left px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">Total Paid</th>
                  <th scope="col" className="text-right px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {agents.map(a => (
                  <tr key={a.agent_name} className="border-t border-gray-50 hover:bg-gray-50/60 transition-colors duration-100 cursor-default">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-gray-800 whitespace-nowrap">{a.agent_name}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center justify-center min-w-[28px] h-7 px-2 rounded-full bg-[#14284b]/5 text-[#14284b] text-xs font-bold">
                        {a.total}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {a.open}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-500">
                        <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                        {a.closed}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-gray-700 font-medium whitespace-nowrap">{fmt$(a.total_premium)}</td>
                    <td className="px-5 py-3.5 text-sm text-gray-700 font-medium whitespace-nowrap">{fmt$(a.total_paid)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => navigate(`/agents/${encodeURIComponent(a.agent_name)}`)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-[#14284b] hover:bg-[#e8edf5] transition-all"
                          title="View agent claims"
                        >
                          <Eye size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && total > 0 && (
          <div className="flex items-center justify-between px-6 py-3.5 border-t border-gray-50">
            <p className="text-xs text-gray-400">Showing {from}–{to} of {total}</p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg text-gray-400 hover:text-[#14284b] hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft size={15} />
              </button>
              {buildPageButtons(page, lastPage).map((item, idx) =>
                item === '…' ? (
                  <span key={`ellipsis-${idx}`} className="px-1 text-gray-300 text-xs">…</span>
                ) : (
                  <button
                    key={item}
                    onClick={() => setPage(item)}
                    className={`w-7 h-7 rounded-lg text-xs font-medium transition-all ${
                      item === page ? 'bg-[#14284b] text-white' : 'text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    {item}
                  </button>
                )
              )}
              <button
                onClick={() => setPage(p => Math.min(lastPage, p + 1))}
                disabled={page === lastPage}
                className="p-1.5 rounded-lg text-gray-400 hover:text-[#14284b] hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>
      
    </div>
  )
}
