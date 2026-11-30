import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import {
  ClipboardList, Plus, Search, Pencil, Trash2, ChevronLeft, ChevronRight,
  Download, SlidersHorizontal, X, ArrowUpDown, ArrowUp, ArrowDown,
  FolderOpen, FolderCheck, DollarSign, TrendingUp,
} from 'lucide-react'
import { claimService } from '../../services/claimService'
import { carrierService } from '../../services/carrierService'
import { claimTypeService } from '../../services/claimTypeService'
import { policyService } from '../../services/policyService'
import type { Claim, ClaimStats } from '../../types/claim'
import type { Carrier } from '../../types/carrier'
import type { ClaimType } from '../../types/claimType'
import type { Policy } from '../../types/policy'
import DeleteModal from '../../components/ui/DeleteModal'
import RangeSlider from '../../components/ui/RangeSlider'
import { buildPageButtons } from '../../lib/pagination'

const PAGE_SIZE = 10
const CURRENT_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: CURRENT_YEAR - 2009 }, (_, i) => CURRENT_YEAR - i)
const MIN_AGE_HOME = 1940
const MAX_AGE_HOME = CURRENT_YEAR
const MIN_AGE_ROOF = 1940
const MAX_AGE_ROOF = CURRENT_YEAR
const MIN_AGE_DRIVER = 15
const MAX_AGE_DRIVER = 100
const MAX_PREMIUM = 1_000_000
const MAX_PAID = 1_000_000

const statusDisplay = (status: number) => status === 1
  ? { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', label: 'Open' }
  : { bg: 'bg-gray-100', text: 'text-gray-500', dot: 'bg-gray-400', label: 'Closed' }

const emptyFilters = {
  year: '', policy_type: '', claim_type: '', carrier: '',
  status: '', telematics: '', multi_mono_line: '', agent_name: '',
  zip_code: '', lob_date: '',
  age_of_home_min: '', age_of_home_max: '',
  age_of_roof_min: '', age_of_roof_max: '',
  age_of_driver_min: '', age_of_driver_max: '',
  premium_min: '', premium_max: '',
  paid_min: '', paid_max: '',
}

const emptyRangeInputs = {
  age_of_home_min: '', age_of_home_max: '',
  age_of_roof_min: '', age_of_roof_max: '',
  age_of_driver_min: '', age_of_driver_max: '',
  premium_min: '', premium_max: '',
  paid_min: '', paid_max: '',
}

const selCls = 'w-full text-sm rounded-xl border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#14284b]/20 focus:border-[#14284b]/40 text-gray-700 bg-white'
const inpCls = 'w-full text-sm rounded-xl border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#14284b]/20 focus:border-[#14284b]/40 text-gray-700 placeholder:text-gray-300 bg-white'
const lblCls = 'block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1'

export default function ClaimsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  const [claims, setClaims] = useState<Claim[]>([])
  const [total, setTotal] = useState(0)
  const [lastPage, setLastPage] = useState(1)
  const [page, setPage] = useState(() => Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [fetchKey, setFetchKey] = useState(0)

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')

  const initialFilters = () => {
    const f = { ...emptyFilters }
    ;(Object.keys(emptyFilters) as (keyof typeof emptyFilters)[]).forEach(k => {
      const v = searchParams.get(k)
      if (v) f[k] = v
    })
    return f
  }

  const [showFilters, setShowFilters] = useState(() =>
    (Object.keys(emptyFilters) as (keyof typeof emptyFilters)[]).some(k => !!searchParams.get(k)))
  const [filters, setFilters] = useState(initialFilters)
  const [rangeInputs, setRangeInputs] = useState<typeof emptyRangeInputs>(() => {
    const r = { ...emptyRangeInputs }
    ;(Object.keys(emptyRangeInputs) as (keyof typeof emptyRangeInputs)[]).forEach(k => {
      const v = searchParams.get(k)
      if (v) r[k] = v
    })
    return r
  })
  const [sortBy, setSortBy] = useState('')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const [carriers, setCarriers] = useState<Carrier[]>([])
  const [claimTypes, setClaimTypes] = useState<ClaimType[]>([])
  const [policyTypes, setPolicyTypes] = useState<Policy[]>([])
  const [refDataError, setRefDataError] = useState<string | null>(null)

  const [stats, setStats] = useState<ClaimStats | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<Claim | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      carrierService.list({ all: true }),
      claimTypeService.list({ all: true }),
      policyService.list({ all: true }),
    ]).then(([carriersRes, claimTypesRes, policyTypesRes]) => {
      setCarriers(carriersRes.data)
      setClaimTypes(claimTypesRes.data)
      setPolicyTypes(policyTypesRes.data)
    }).catch(() => setRefDataError('Could not load filter options. Please refresh the page.'))
  }, [])

  useEffect(() => {
    if (search === searchInput) return
    const t = setTimeout(() => { setSearch(searchInput); setPage(1) }, 400)
    return () => clearTimeout(t)
  }, [searchInput, search])

  useEffect(() => {
    const changed = (Object.keys(rangeInputs) as (keyof typeof rangeInputs)[]).some(k => filters[k] !== rangeInputs[k])
    if (!changed) return
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, ...rangeInputs }))
      setPage(1)
    }, 400)
    return () => clearTimeout(t)
  }, [rangeInputs, filters])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    const params: Record<string, string | number | undefined> = { page, search: search || undefined, sort_by: sortBy || undefined, sort_dir: sortBy ? sortDir : undefined }
    Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v })
    claimService
      .list(params)
      .then(res => {
        if (active) {
          setClaims(res.data ?? [])
          setTotal(res.total ?? 0)
          setLastPage(res.last_page ?? 1)
          if (res.stats) setStats(res.stats)
        }
      })
      .catch(() => { if (active) setError('Failed to load claims. Please try again.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [page, search, filters, fetchKey, sortBy, sortDir])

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

  const setFilter = (key: keyof typeof emptyFilters) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setFilters(f => ({ ...f, [key]: e.target.value }))
      setPage(1)
    }

  const setRangeFilter = (key: keyof typeof emptyRangeInputs, value: string) => {
    setRangeInputs(r => ({ ...r, [key]: value }))
  }

  const clearFilters = () => { setFilters(emptyFilters); setRangeInputs(emptyRangeInputs); setPage(1) }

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

  const activeFilterCount = Object.values(filters).filter(v => v !== '').length

  const handleExport = async () => {
    setExporting(true)
    setExportError(null)
    try {
      const exportParams: Record<string, string | undefined> = { search: search || undefined }
      Object.entries(filters).forEach(([k, v]) => { if (v) exportParams[k] = v })
      const blob = await claimService.export(exportParams)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = 'claims.csv'
      document.body.appendChild(a); a.click(); document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch {
      setExportError('Export failed. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await claimService.remove(deleteTarget.id)
      setDeleteTarget(null)
      refresh()
    } catch {
      setDeleteError('Could not delete this claim. It may be referenced by other records.')
    } finally {
      setDeleting(false)
    }
  }

  const fmtMoney = (n: number | null | undefined) => {
    if (n == null || n === 0) return '—'
    if (n >= 1_000_000) return '$' + (n / 1_000_000).toFixed(1) + 'M'
    if (n >= 1_000) return '$' + (n / 1_000).toFixed(1) + 'K'
    return '$' + n.toFixed(0)
  }

  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const to = Math.min(page * PAGE_SIZE, total)

  return (
    <div className="space-y-6">

      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#14284b] tracking-tight">Claims Management</h1>
          <p className="text-xs text-gray-400 mt-0.5">Create and manage insurance claims</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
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
              onClick={() => navigate('/claims/create', { state: { from: `${location.pathname}${location.search}` } })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#14284b] text-white text-sm font-semibold hover:bg-[#1a3362] active:scale-95 transition-all shadow-sm"
            >
              <Plus size={15} />
              Add Claim
            </button>
          </div>
          {exportError && <p className="text-xs text-red-500">{exportError}</p>}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          {
            label: 'Total Claims',
            display: stats != null ? String(stats.total_claims) : null,
            icon: <ClipboardList size={18} className="text-[#14284b]" />,
            bg: 'bg-[#eef1f7]',
            text: 'text-[#14284b]',
          },
          {
            label: 'Open Claims',
            display: stats != null ? String(stats.open_claims) : null,
            icon: <FolderOpen size={18} className="text-emerald-600" />,
            bg: 'bg-emerald-50',
            text: 'text-emerald-700',
          },
          {
            label: 'Closed Claims',
            display: stats != null ? String(stats.closed_claims) : null,
            icon: <FolderCheck size={18} className="text-gray-400" />,
            bg: 'bg-gray-100',
            text: 'text-gray-500',
          },
          {
            label: 'Total Paid',
            display: stats != null ? fmtMoney(stats.total_paid) : null,
            icon: <DollarSign size={18} className="text-amber-500" />,
            bg: 'bg-amber-50',
            text: 'text-amber-700',
          },
          {
            label: 'Avg Claim',
            display: stats != null ? fmtMoney(stats.avg_claim) : null,
            icon: <TrendingUp size={18} className="text-violet-500" />,
            bg: 'bg-violet-50',
            text: 'text-violet-700',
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
              placeholder="Search by claim no, agent or insured name…"
              className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-[#14284b]/30 focus:outline-none focus:ring-2 focus:ring-[#14284b]/20 focus:border-[#14284b]/40 placeholder:text-gray-400 text-gray-700"
            />
          </div>
          <button
            onClick={() => setShowFilters(v => !v)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm font-semibold transition-all ${
              showFilters || activeFilterCount > 0
                ? 'border-[#14284b]/30 bg-[#14284b]/5 text-[#14284b]'
                : 'border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            <SlidersHorizontal size={14} />
            Filters
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#14284b] text-white text-[10px] font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>
          {activeFilterCount > 0 && (
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-50 border border-red-100 transition-all"
            >
              <X size={12} />
              Clear
            </button>
          )}
        </div>

        {/* Advanced Filter Panel */}
        {showFilters && (
          <div className="px-6 py-5 border-b border-gray-100 bg-gray-50/50 space-y-4">

            {refDataError && (
              <p className="text-xs text-amber-600 bg-amber-50 border border-amber-100 px-3 py-2 rounded-lg">{refDataError}</p>
            )}

            {/* Dropdowns grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <div>
                <label className={lblCls}>Year</label>
                <select value={filters.year} onChange={setFilter('year')} className={selCls}>
                  <option value="">All Years</option>
                  {YEARS.map(y => <option key={y} value={String(y)}>{y}</option>)}
                </select>
              </div>
              <div>
                <label className={lblCls}>Types of Policy</label>
                <select value={filters.policy_type} onChange={setFilter('policy_type')} className={selCls}>
                  <option value="">All</option>
                  {policyTypes.map(pt => <option key={pt.id} value={pt.id.toString()}>{pt.title}</option>)}
                </select>
              </div>
              <div>
                <label className={lblCls}>Type of Claim</label>
                <select value={filters.claim_type} onChange={setFilter('claim_type')} className={selCls}>
                  <option value="">All</option>
                  {claimTypes.map(ct => <option key={ct.id} value={ct.id.toString()}>{ct.title}</option>)}
                </select>
              </div>
              <div>
                <label className={lblCls}>Carrier</label>
                <select value={filters.carrier} onChange={setFilter('carrier')} className={selCls}>
                  <option value="">All</option>
                  {carriers.map(c => <option key={c.id} value={c.id.toString()}>{c.title}</option>)}
                </select>
              </div>
              <div>
                <label className={lblCls}>Status</label>
                <select value={filters.status} onChange={setFilter('status')} className={selCls}>
                  <option value="">All</option>
                  <option value="1">Open</option>
                  <option value="0">Closed</option>
                </select>
              </div>
              <div>
                <label className={lblCls}>Telematics</label>
                <select value={filters.telematics} onChange={setFilter('telematics')} className={selCls}>
                  <option value="">All</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>
              <div>
                <label className={lblCls}>Line</label>
                <select value={filters.multi_mono_line} onChange={setFilter('multi_mono_line')} className={selCls}>
                  <option value="">All</option>
                  <option value="Multi">Multi</option>
                  <option value="Mono">Mono</option>
                </select>
              </div>
              <div>
                <label className={lblCls}>Agent</label>
                <input
                  type="text"
                  value={filters.agent_name}
                  onChange={setFilter('agent_name')}
                  placeholder="Any agent"
                  className={inpCls}
                />
              </div>
              <div>
                <label className={lblCls}>Zip Code</label>
                <input
                  type="text"
                  value={filters.zip_code}
                  onChange={setFilter('zip_code')}
                  placeholder="Any zip"
                  className={inpCls}
                />
              </div>
              <div>
                <label className={lblCls}>LOB Date</label>
                <input type="date" value={filters.lob_date} onChange={setFilter('lob_date')} className={inpCls} />
              </div>
            </div>

            {/* Range filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <RangeSlider
                label="Age of Home" unit="" min={MIN_AGE_HOME} max={MAX_AGE_HOME} step={1}
                filterMin={rangeInputs.age_of_home_min} filterMax={rangeInputs.age_of_home_max}
                onMinChange={v => setRangeFilter('age_of_home_min', v)}
                onMaxChange={v => setRangeFilter('age_of_home_max', v)}
              />
              <RangeSlider
                label="Age of Roof" unit="" min={MIN_AGE_ROOF} max={MAX_AGE_ROOF} step={1}
                filterMin={rangeInputs.age_of_roof_min} filterMax={rangeInputs.age_of_roof_max}
                onMinChange={v => setRangeFilter('age_of_roof_min', v)}
                onMaxChange={v => setRangeFilter('age_of_roof_max', v)}
              />
              <RangeSlider
                label="Age of Driver" unit="" min={MIN_AGE_DRIVER} max={MAX_AGE_DRIVER} step={1}
                filterMin={rangeInputs.age_of_driver_min} filterMax={rangeInputs.age_of_driver_max}
                onMinChange={v => setRangeFilter('age_of_driver_min', v)}
                onMaxChange={v => setRangeFilter('age_of_driver_max', v)}
              />
              <RangeSlider
                label="Premium" unit="$" min={0} max={MAX_PREMIUM} step={1000}
                filterMin={rangeInputs.premium_min} filterMax={rangeInputs.premium_max}
                onMinChange={v => setRangeFilter('premium_min', v)}
                onMaxChange={v => setRangeFilter('premium_max', v)}
              />
              <RangeSlider
                label="Paid" unit="$" min={0} max={MAX_PAID} step={1000}
                filterMin={rangeInputs.paid_min} filterMax={rangeInputs.paid_max}
                onMinChange={v => setRangeFilter('paid_min', v)}
                onMaxChange={v => setRangeFilter('paid_max', v)}
              />
            </div>

          </div>
        )}

        {/* Table body */}
        {error ? (
          <div className="flex items-center justify-center py-16 text-sm text-gray-400">{error}</div>
        ) : loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-6 h-6 border-2 border-[#14284b]/20 border-t-[#14284b] rounded-full animate-spin" />
          </div>
        ) : claims.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <ClipboardList size={32} className="mb-3 text-gray-200" />
            <p className="text-sm">No claims found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[800px]">
              <thead>
                <tr className="bg-gray-50/80">
                  {sortableTh('ID', 'id')}
                  {sortableTh('Claim No', 'claim_number')}
                  {sortableTh('Agent Name', 'agent_name')}
                  {sortableTh('Insured Name', 'insured_name')}
                  {sortableTh('Policy Number', 'policy_number')}
                  {sortableTh('Status', 'status')}
                  {sortableTh('Created At', 'created_at')}
                  <th scope="col" className="text-right px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {claims.map(c => {
                  const sc = statusDisplay(c.status)
                  return (
                    <tr key={c.id} className="border-t border-gray-50 hover:bg-gray-50/60 transition-colors duration-100 cursor-default">
                      <td className="px-5 py-3.5 text-xs text-gray-400 font-mono">{c.id}</td>
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-[#14284b] text-xs font-mono tracking-wide">{c.claim_number}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-gray-800 whitespace-nowrap">{c.agent_name}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-gray-800 whitespace-nowrap">{c.insured_name}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-xs text-gray-500 font-mono">{c.policy_number}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${sc.bg} ${sc.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                          {sc.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-gray-400 whitespace-nowrap">
                        {new Date(c.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => navigate(`/claims/${c.id}/edit`, { state: { from: `${location.pathname}${location.search}` } })}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-[#14284b] hover:bg-[#e8edf5] transition-all"
                            title="Edit claim"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(c)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
                            title="Delete claim"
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

      <DeleteModal
        open={deleteTarget !== null}
        title="Delete Claim"
        itemName={deleteTarget?.claim_number ?? ''}
        deleting={deleting}
        error={deleteError}
        onClose={() => { setDeleteTarget(null); setDeleteError(null) }}
        onConfirm={handleDelete}
      />

    </div>
  )
}
