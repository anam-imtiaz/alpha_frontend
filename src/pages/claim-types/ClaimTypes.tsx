import { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import {
  Tag, Plus, Search, Pencil, Trash2, ChevronLeft, ChevronRight, Download,
  ArrowUpDown, ArrowUp, ArrowDown, CheckCircle2, XCircle,
} from 'lucide-react'
import { claimTypeService } from '../../services/claimTypeService'
import type { ClaimType, RefStats } from '../../types/claimType'
import DeleteModal from '../../components/ui/DeleteModal'
import { buildPageButtons } from '../../lib/pagination'

const PAGE_SIZE = 10

const statusDisplay = (active: boolean) => active
  ? { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', label: 'Active' }
  : { bg: 'bg-gray-100',  text: 'text-gray-500',    dot: 'bg-gray-400',    label: 'Inactive' }

export default function ClaimTypesPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  const [claimTypes, setClaimTypes] = useState<ClaimType[]>([])
  const [total, setTotal] = useState(0)
  const [lastPage, setLastPage] = useState(1)
  const [page, setPage] = useState(() => Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [fetchKey, setFetchKey] = useState(0)

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sortBy, setSortBy] = useState('')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const [stats, setStats] = useState<RefStats | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<ClaimType | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    if (search === searchInput) return
    const t = setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 400)
    return () => clearTimeout(t)
  }, [searchInput, search])

  const prevStatusFilter = useRef(statusFilter)
  useEffect(() => {
    if (prevStatusFilter.current === statusFilter) return
    prevStatusFilter.current = statusFilter
    setPage(1)
  }, [statusFilter])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    claimTypeService
      .list({
        page,
        search: search || undefined,
        status: statusFilter || undefined,
        sort_by: sortBy || undefined,
        sort_dir: sortBy ? sortDir : undefined,
      })
      .then(res => {
        if (active) {
          setClaimTypes(res.data ?? [])
          setTotal(res.total ?? 0)
          setLastPage(res.last_page ?? 1)
          if (res.stats) setStats(res.stats)
        }
      })
      .catch(() => {
        if (active) setError('Failed to load claim types. Please try again.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [page, search, statusFilter, sortBy, sortDir, fetchKey])

  useEffect(() => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev)
      if (page > 1) next.set('page', String(page))
      else next.delete('page')
      return next
    }, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page])

  const refresh = () => setFetchKey(k => k + 1)

  const handleExport = async () => {
    setExporting(true)
    try {
      const blob = await claimTypeService.export({ search: search || undefined, status: statusFilter || undefined })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'claim-types.csv'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch {
      setError('Export failed. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await claimTypeService.remove(deleteTarget.id)
      setDeleteTarget(null)
      refresh()
    } catch {
      setDeleteError('Could not delete this claim type. It may be referenced by other records.')
    } finally {
      setDeleting(false)
    }
  }

  const handleSort = (col: string) => {
    if (sortBy === col) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(col)
      setSortDir('asc')
    }
    setPage(1)
  }

  const SortIcon = ({ col }: { col: string }) => {
    if (sortBy !== col) return <ArrowUpDown size={11} className="ml-1 opacity-30" />
    return sortDir === 'asc'
      ? <ArrowUp size={11} className="ml-1 text-[#14284b]" />
      : <ArrowDown size={11} className="ml-1 text-[#14284b]" />
  }

  const sortableTh = (label: string, col: string) =>
    <th
      scope="col"
      onClick={() => handleSort(col)}
      className="text-left px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap cursor-pointer select-none hover:text-gray-600 transition-colors"
    >
      <span className="inline-flex items-center gap-0.5">{label}<SortIcon col={col} /></span>
    </th>

  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const to = Math.min(page * PAGE_SIZE, total)

  return (
    <div className="space-y-6">

      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#14284b] tracking-tight">Claim Type Management</h1>
          <p className="text-xs text-gray-400 mt-0.5">Create and manage claim types</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            disabled={exporting || loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50 active:scale-95 transition-all"
          >
            <Download size={15} />
            {exporting ? 'Exporting…' : 'Export'}
          </button>
          <button
            onClick={() => navigate('/claim-types/create', { state: { from: `${location.pathname}${location.search}` } })}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#14284b] text-white text-sm font-semibold hover:bg-[#1a3362] active:scale-95 transition-all shadow-sm"
          >
            <Plus size={15} />
            Add Claim Type
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: 'Total Claim Types',
            display: stats != null ? String(stats.total) : null,
            icon: <Tag size={18} className="text-[#14284b]" />,
            bg: 'bg-[#eef1f7]',
            text: 'text-[#14284b]',
          },
          {
            label: 'Active',
            display: stats != null ? String(stats.active) : null,
            icon: <CheckCircle2 size={18} className="text-emerald-600" />,
            bg: 'bg-emerald-50',
            text: 'text-emerald-700',
          },
          {
            label: 'Inactive',
            display: stats != null ? String(stats.inactive) : null,
            icon: <XCircle size={18} className="text-gray-400" />,
            bg: 'bg-gray-100',
            text: 'text-gray-500',
          },
        ].map(card => (
          <div key={card.label} className="bg-white rounded-2xl border border-gray-100 px-5 py-4 flex items-center gap-4 hover:shadow-md transition-shadow duration-200">
            <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center shrink-0`}>
              {card.icon}
            </div>
            <div>
              <p className="text-xs text-gray-400 font-medium">{card.label}</p>
              <p className={`text-2xl font-bold mt-0.5 ${card.text}`}>
                {card.display == null
                  ? <span className="inline-block w-10 h-5 bg-gray-100 rounded animate-pulse" />
                  : card.display}
              </p>
            </div>
          </div>
        ))}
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
              placeholder="Search by claim type name…"
              className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-[#14284b]/30 focus:outline-none focus:ring-2 focus:ring-[#14284b]/20 focus:border-[#14284b]/40 placeholder:text-gray-400 text-gray-700"
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="text-sm rounded-xl border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#14284b]/20 text-gray-600"
          >
            <option value="">All Statuses</option>
            <option value="1">Active</option>
            <option value="0">Inactive</option>
          </select>
        </div>

        {/* Table body */}
        {error ? (
          <div className="flex items-center justify-center py-16 text-sm text-gray-400">{error}</div>
        ) : loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-6 h-6 border-2 border-[#14284b]/20 border-t-[#14284b] rounded-full animate-spin" />
          </div>
        ) : claimTypes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <Tag size={32} className="mb-3 text-gray-200" />
            <p className="text-sm">No claim types found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[500px]">
              <thead>
                <tr className="bg-gray-50/80">
                  {sortableTh('ID', 'id')}
                  {sortableTh('Title', 'title')}
                  {sortableTh('Status', 'status')}
                  {sortableTh('Created At', 'created_at')}
                  <th scope="col" className="text-right px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {claimTypes.map(ct => {
                  const sc = statusDisplay(ct.status)
                  return (
                    <tr key={ct.id} className="border-t border-gray-50 hover:bg-gray-50/60 transition-colors duration-100 cursor-default">
                      <td className="px-5 py-3.5 text-xs text-gray-400 font-mono">{ct.id}</td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-gray-800 whitespace-nowrap">{ct.title}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${sc.bg} ${sc.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                          {sc.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-gray-400 whitespace-nowrap">
                        {new Date(ct.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => navigate(`/claim-types/${ct.id}/edit`, { state: { from: `${location.pathname}${location.search}` } })}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-[#14284b] hover:bg-[#e8edf5] transition-all"
                            title="Edit claim type"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(ct)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
                            title="Delete claim type"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && total > 0 && (
          <div className="flex items-center justify-between px-6 py-3.5 border-t border-gray-50">
            <p className="text-xs text-gray-400">
              Showing {from}–{to} of {total}
            </p>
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

      <DeleteModal
        open={deleteTarget !== null}
        title="Delete Claim Type"
        itemName={deleteTarget?.title ?? ''}
        deleting={deleting}
        error={deleteError}
        onClose={() => { setDeleteTarget(null); setDeleteError(null) }}
        onConfirm={handleDelete}
      />

    </div>
  )
}
