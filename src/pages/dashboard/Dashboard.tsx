import { useState, useEffect, useRef, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  DollarSign, TrendingUp, Shield, Loader2, SlidersHorizontal, X,
  FileSpreadsheet, FileText, ArrowLeft, ArrowUp, ArrowDown, ArrowUpDown,
} from 'lucide-react'
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell,
} from 'recharts'
import { carrierService } from '../../services/carrierService'
import { claimTypeService } from '../../services/claimTypeService'
import { policyService } from '../../services/policyService'
import type { Carrier } from '../../types/carrier'
import type { ClaimType } from '../../types/claimType'
import type { Policy } from '../../types/policy'
import type { AgentStat, AgentYearRow, ClaimSummary, MonthStat } from '../../services/statsService'
import { statsService } from '../../services/statsService'
import RangeSlider from '../../components/ui/RangeSlider'
import { buildPageButtons } from '../../lib/pagination'

// ─── formatting ──────────────────────────────────────────────────────────────

function fmtAmount(n: number): string {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function fmtCompact(n: number | null | undefined): string {
  if (n == null || n === 0) return '—'
  if (n >= 1_000_000) return '$' + (n / 1_000_000).toFixed(1) + 'M'
  if (n >= 1_000) return '$' + (n / 1_000).toFixed(1) + 'K'
  return '$' + n.toFixed(0)
}

function fmtTooltipValue(v: unknown): string {
  if (typeof v === 'number') return fmtCompact(v)
  if (typeof v === 'string') return fmtCompact(Number(v))
  if (Array.isArray(v) && typeof v[0] === 'number') return fmtCompact(v[0])
  return '—'
}

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']


// ─── count-up animation ──────────────────────────────────────────────────────

function AnimatedAmount({ target, duration = 1100 }: { target: number; duration?: number }) {
  const [display, setDisplay] = useState(0)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    setDisplay(0)
    let startTime: number | null = null
    const animate = (ts: number) => {
      if (!startTime) startTime = ts
      const p = Math.min((ts - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 3)
      setDisplay(eased * target)
      if (p < 1) rafRef.current = requestAnimationFrame(animate)
    }
    rafRef.current = requestAnimationFrame(animate)
    return () => { if (rafRef.current !== null) cancelAnimationFrame(rafRef.current) }
  }, [target, duration])

  return <>{fmtAmount(display)}</>
}

// ─── filter helpers ───────────────────────────────────────────────────────────

const CURRENT_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: CURRENT_YEAR - 2009 }, (_, i) => CURRENT_YEAR - i)
const PAGE_SIZE = 10
const MIN_AGE_HOME   = 1940
const MAX_AGE_HOME   = CURRENT_YEAR
const MIN_AGE_ROOF   = 1940
const MAX_AGE_ROOF   = CURRENT_YEAR
const MIN_AGE_DRIVER = 15
const MAX_AGE_DRIVER = 100
const MAX_PREMIUM    = 1_000_000
const MAX_PAID       = 1_000_000

const emptyFilters = {
  year: '', policy_type: '', claim_type: '', carrier: '',
  status: '', telematics: '', multi_mono_line: '',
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

const CARRIER_COLORS = ['#0284c7', '#7c3aed', '#d97706', '#e11d48', '#ea580c', '#0d9488', '#4338ca']

const CARRIER_CARD_STYLES = [
  { gradient: 'linear-gradient(135deg,#0284c7 0%,#38bdf8 100%)', shadow: 'hover:shadow-sky-300/50' },
  { gradient: 'linear-gradient(135deg,#7c3aed 0%,#c084fc 100%)', shadow: 'hover:shadow-violet-300/50' },
  { gradient: 'linear-gradient(135deg,#d97706 0%,#fbbf24 100%)', shadow: 'hover:shadow-amber-300/50' },
  { gradient: 'linear-gradient(135deg,#e11d48 0%,#fb7185 100%)', shadow: 'hover:shadow-rose-300/50' },
  { gradient: 'linear-gradient(135deg,#ea580c 0%,#fb923c 100%)', shadow: 'hover:shadow-orange-300/50' },
  { gradient: 'linear-gradient(135deg,#0d9488 0%,#2dd4bf 100%)', shadow: 'hover:shadow-teal-300/50' },
  { gradient: 'linear-gradient(135deg,#4338ca 0%,#818cf8 100%)', shadow: 'hover:shadow-indigo-300/50' },
]

const isOtherCarrier = (title: string) => title.trim().toLowerCase() === 'other'

const selCls = 'w-full text-sm rounded-xl border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#14284b]/20 focus:border-[#14284b]/40 text-gray-700 bg-white'
const inpCls = 'w-full text-sm rounded-xl border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#14284b]/20 focus:border-[#14284b]/40 text-gray-700 placeholder:text-gray-300 bg-white'
const lblCls = 'block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1'

// ─── static data ─────────────────────────────────────────────────────────────

interface StatDef {
  label: string
  rawValue: number
  icon: React.ElementType
  gradient: string
  shadow: string
  carrierId?: number
}

// ─── custom hooks ─────────────────────────────────────────────────────────────

function useDashboardRefData() {
  const [carriers, setCarriers]         = useState<Carrier[]>([])
  const [claimTypes, setClaimTypes]     = useState<ClaimType[]>([])
  const [policyTypes, setPolicyTypes]   = useState<Policy[]>([])
  const [refDataError, setRefDataError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      carrierService.list({ all: true }),
      claimTypeService.list({ all: true }),
      policyService.list({ all: true }),
    ]).then(([c, ct, pt]) => {
      setCarriers(c.data)
      setClaimTypes(ct.data)
      setPolicyTypes(pt.data)
    }).catch(() => setRefDataError('Could not load filter options. Some dropdowns may be empty.'))
  }, [])

  return { carriers, claimTypes, policyTypes, refDataError }
}

function useDashboardData(filters: typeof emptyFilters) {
  const [claimSummary, setClaimSummary] = useState<ClaimSummary | null>(null)
  const [loadingStats, setLoadingStats] = useState(true)
  const [statsError, setStatsError]     = useState<string | null>(null)
  const [agentStats, setAgentStats]     = useState<AgentYearRow[] | null>(null)
  const [loadingAgents, setLoadingAgents] = useState(true)
  const [agentError, setAgentError]     = useState<string | null>(null)

  useEffect(() => {
    setLoadingStats(true)
    setLoadingAgents(true)
    setStatsError(null)
    setAgentError(null)
    const params: Record<string, string> = {}
    Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v })
    Promise.allSettled([
      statsService.claimSummary(params),
      statsService.carrierByAgent(params),
    ]).then(([summaryResult, agentResult]) => {
      if (summaryResult.status === 'fulfilled') setClaimSummary(summaryResult.value)
      else setStatsError('Could not load claim statistics.')
      if (agentResult.status === 'fulfilled') {
        setAgentStats((agentResult.value as AgentStat[]).flatMap(a =>
          (a.years ?? []).map(y => ({ agent_name: a.agent_name, ...y }))
        ))
      } else setAgentError('Could not load agent details.')
    }).finally(() => {
      setLoadingStats(false)
      setLoadingAgents(false)
    })
  }, [filters])

  return { claimSummary, loadingStats, statsError, agentStats, loadingAgents, agentError }
}

function useMonthStats(claimsViewMode: 'year' | 'month', filters: typeof emptyFilters) {
  const [monthStats, setMonthStats]       = useState<MonthStat[] | null>(null)
  const [loadingMonths, setLoadingMonths] = useState(false)

  useEffect(() => {
    if (claimsViewMode !== 'month') return
    setLoadingMonths(true)
    const params: Record<string, string> = {}
    Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v })
    statsService.claimsByMonth(params)
      .then(data => setMonthStats(data))
      .catch(() => setMonthStats([]))
      .finally(() => setLoadingMonths(false))
  }, [claimsViewMode, filters])

  return { monthStats, loadingMonths }
}

// ─── component ───────────────────────────────────────────────────────────────

export default function Dashboard() {

  const [agentSearch, setAgentSearch]   = useState('')
  const [page, setPage]                 = useState(1)
  const [filters, setFilters]           = useState(emptyFilters)
  const [rangeInputs, setRangeInputs]   = useState(emptyRangeInputs)
  const [showFilters, setShowFilters]   = useState(false)
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null)
  const [claimsViewMode, setClaimsViewMode] = useState<'year' | 'month'>('year')
  const [agentSortBy, setAgentSortBy]   = useState<string>('agent_name')
  const [agentSortDir, setAgentSortDir] = useState<'asc' | 'desc'>('asc')

  const { carriers, claimTypes, policyTypes, refDataError } = useDashboardRefData()
  const { claimSummary, loadingStats, statsError, agentStats, loadingAgents, agentError } =
    useDashboardData(filters)
  const { monthStats, loadingMonths } = useMonthStats(claimsViewMode, filters)

  const displayCarriers = useMemo(
    () => carriers.filter(c => !isOtherCarrier(c.title)).slice().sort((a, b) => a.title.localeCompare(b.title)),
    [carriers],
  )

  const setFilter = (key: keyof typeof emptyFilters) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setFilters(f => ({ ...f, [key]: e.target.value }))
      setPage(1)
    }

  const setRangeFilter = (key: keyof typeof emptyRangeInputs, value: string) => {
    setRangeInputs(r => ({ ...r, [key]: value }))
  }

  useEffect(() => {
    const changed = (Object.keys(rangeInputs) as (keyof typeof rangeInputs)[]).some(k => filters[k] !== rangeInputs[k])
    if (!changed) return
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, ...rangeInputs }))
      setPage(1)
    }, 400)
    return () => clearTimeout(t)
  }, [rangeInputs, filters])

  const clearFilters = () => { setFilters(emptyFilters); setRangeInputs(emptyRangeInputs); setPage(1) }

  const activeFilterCount = Object.values(filters).filter(v => v !== '').length

  const exportExcel = () => {
    const p: Record<string, string> = {}
    Object.entries(filters).forEach(([k, v]) => { if (v) p[k] = v })
    statsService.exportExcel(p)
  }
  const exportPdf = () => {
    const p: Record<string, string> = {}
    Object.entries(filters).forEach(([k, v]) => { if (v) p[k] = v })
    statsService.exportPdf(p)
  }

  const q = agentSearch.trim().toLowerCase()

  const filtered = useMemo(
    () => (agentStats ?? []).filter(a => !q || a.agent_name.toLowerCase().includes(q)),
    [agentStats, q],
  )

  // when agent search is active, derive stats from the matching rows
  const displaySummary = useMemo((): ClaimSummary | null => {
    if (!claimSummary) return null
    if (!q || filtered.length === 0) return claimSummary
    const total_claim_amount = filtered.reduce((s, r) => s + r.total_claim_amount, 0)
    // Derive implied claim counts per row (total / avg) to compute a proper weighted average.
    const total_implied_claims = filtered.reduce(
      (s, r) => s + (r.avg_claim_amount > 0 ? r.total_claim_amount / r.avg_claim_amount : 0), 0,
    )
    const avg_claim_amount = total_implied_claims > 0 ? total_claim_amount / total_implied_claims : 0
    const carrier_totals: Record<string, number> = {}
    filtered.forEach(r => {
      Object.entries(r.carrier_totals).forEach(([title, val]) => {
        carrier_totals[title] = (carrier_totals[title] ?? 0) + val
      })
    })
    return {
      total_claims: Math.round(total_implied_claims),
      avg_claim_amount,
      total_claim_amount,
      carrier_totals,
    }
  }, [claimSummary, filtered, q])

  const stats = useMemo((): StatDef[] | null => {
    if (!displaySummary) return null
    return [
      { label: 'Average Claim Amount', rawValue: displaySummary.avg_claim_amount ?? 0, icon: TrendingUp, gradient: 'linear-gradient(135deg,#14284b 0%,#2a4a7f 100%)', shadow: 'hover:shadow-[#14284b]/30' },
      { label: 'Total Claim Amount',   rawValue: displaySummary.total_claim_amount,    icon: DollarSign, gradient: 'linear-gradient(135deg,#059669 0%,#34d399 100%)', shadow: 'hover:shadow-emerald-300/50' },
      ...displayCarriers.map((c, i): StatDef => {
        const style = CARRIER_CARD_STYLES[i % CARRIER_CARD_STYLES.length]
        return {
          label: `Total ${c.title} Amount`,
          rawValue: displaySummary.carrier_totals[c.title] ?? 0,
          icon: Shield,
          gradient: style.gradient,
          shadow: style.shadow,
          carrierId: c.id,
        }
      }),
    ]
  }, [displaySummary, displayCarriers])

  const claimsLinkFor = (stat: StatDef) => {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v) })
    if (agentSearch.trim()) params.set('agent_name', agentSearch.trim())
    if (stat.carrierId != null) params.set('carrier', String(stat.carrierId))
    const qs = params.toString()
    return qs ? `/claims?${qs}` : '/claims'
  }

  const carrierChartData = useMemo(() => {
    if (!displaySummary) return []
    return displayCarriers
      .map(c => ({ name: c.title, value: displaySummary.carrier_totals[c.title] ?? 0 }))
      .filter(d => d.value > 0)
  }, [displaySummary, displayCarriers])

  const yearChartData = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.forEach(r => {
      const yr = Number(r.year)
      if (!yr || yr < 2000 || yr > CURRENT_YEAR + 1) return
      const y = String(yr)
      map[y] = (map[y] ?? 0) + r.total_claim_amount
    })
    return Object.entries(map)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([year, total]) => ({ year, total }))
  }, [filtered])

  const monthChartData = useMemo(() => {
    if (!monthStats) return []
    return monthStats
      .slice()
      .sort((a, b) => a.month - b.month)
      .map(d => ({ month: MONTH_NAMES[(d.month - 1) % 12], total: d.total_claim_amount }))
  }, [monthStats])

  const topAgentChartData = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.forEach(r => {
      map[r.agent_name] = (map[r.agent_name] ?? 0) + r.total_claim_amount
    })
    return Object.entries(map)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([agent, total]) => ({ agent, total }))
  }, [filtered])

  const agentCarrierData = useMemo(() => {
    if (!selectedAgent) return []
    const rows = filtered.filter(r => r.agent_name === selectedAgent)
    return displayCarriers
      .map((c, i) => ({
        name: c.title,
        value: rows.reduce((s, r) => s + (r.carrier_totals[c.title] ?? 0), 0),
        color: CARRIER_COLORS[i % CARRIER_COLORS.length],
      }))
      .filter(d => d.value > 0)
      .sort((a, b) => a.value - b.value)
  }, [selectedAgent, filtered, displayCarriers])

  useEffect(() => { setSelectedAgent(null) }, [filtered])

  const getAgentSortValue = (row: AgentYearRow, key: string): string | number => {
    if (key.startsWith('carrier:')) return row.carrier_totals[key.slice('carrier:'.length)] ?? 0
    return row[key as keyof AgentYearRow] as string | number
  }

  const handleAgentSort = (col: string) => {
    if (agentSortBy === col) {
      setAgentSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setAgentSortBy(col)
      setAgentSortDir('asc')
    }
    setPage(1)
  }

  const sortedFiltered = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const av = getAgentSortValue(a, agentSortBy)
      const bv = getAgentSortValue(b, agentSortBy)
      const cmp = typeof av === 'string' && typeof bv === 'string'
        ? av.localeCompare(bv)
        : (av as number) - (bv as number)
      return agentSortDir === 'asc' ? cmp : -cmp
    })
  }, [filtered, agentSortBy, agentSortDir])

  const agentTableColumns = useMemo(() => [
    { label: 'Agent Name', col: 'agent_name',         align: 'left' as const,  px: 'pl-5 pr-2' },
    { label: 'Avg Claim',  col: 'avg_claim_amount',    align: 'right' as const, px: 'pl-2 pr-3' },
    { label: 'Total Paid', col: 'total_claim_amount',  align: 'right' as const, px: 'px-3' },
    ...displayCarriers.map(c => ({ label: c.title, col: `carrier:${c.title}`, align: 'right' as const, px: 'px-3' })),
    { label: 'Year',       col: 'year',                align: 'right' as const, px: 'pl-3 pr-5' },
  ], [displayCarriers])

  const agentTableTotalRows  = sortedFiltered.length
  const agentTableTotalPages = Math.max(1, Math.ceil(agentTableTotalRows / PAGE_SIZE))
  const agentTableSafePage   = Math.min(page, agentTableTotalPages)
  const agentTablePagedRows  = sortedFiltered.slice((agentTableSafePage - 1) * PAGE_SIZE, agentTableSafePage * PAGE_SIZE)
  const agentTablePageNums   = buildPageButtons(agentTableSafePage, agentTableTotalPages)

  return (
    <div className="space-y-6">

      {/* ── Agency Header ── */}
      <div className="bg-white rounded-2xl border border-gray-100 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-[#14284b] tracking-tight">Agency</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportPdf}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-red-100 text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
          >
            <FileText size={14} />
            Export PDF
          </button>
          <button
            onClick={exportExcel}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-emerald-100 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
          >
            <FileSpreadsheet size={14} />
            Export Excel
          </button>
        </div>
      </div>

      {/* ── Claim Stats ── */}
      {loadingStats ? (
        <div className="bg-white rounded-2xl border border-gray-100 flex items-center justify-center py-14">
          <Loader2 size={22} className="animate-spin text-[#14284b]" />
        </div>
      ) : statsError ? (
        <div className="bg-white rounded-2xl border border-gray-100 flex items-center justify-center py-10 text-sm text-gray-400">
          {statsError}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-5 gap-3">
          {(stats ?? []).map((stat) => { const { label, rawValue, icon: Icon, gradient, shadow } = stat; return (
            <Link
              key={label}
              to={claimsLinkFor(stat)}
              style={{ background: gradient }}
              className={[
                'relative text-left rounded-xl px-3.5 py-3 overflow-hidden transition-all duration-200 group cursor-pointer shadow-sm',
                'hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.97]',
                shadow,
              ].join(' ')}
            >
              <div className="absolute -top-3 -right-3 w-16 h-16 rounded-full bg-white/10 group-hover:scale-125 transition-transform duration-300" />
              <div className="relative flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-white/20 text-white group-hover:scale-110 transition-transform duration-200">
                  <Icon size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white tracking-tight tabular-nums leading-none">
                    <AnimatedAmount target={rawValue} />
                  </p>
                  <p className="text-[10px] font-medium text-white/70 mt-1 leading-snug truncate">{label}</p>
                </div>
              </div>
            </Link>
          )})}
        </div>
      )}

      {/* ── Charts ── */}
      {!loadingAgents && !agentError && filtered.length > 0 && displaySummary && (
        <div className="space-y-4">

          {/* Row 1: Carrier donut + Year trend */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

            {/* Carrier Distribution */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow duration-200">
              <h3 className="text-sm font-bold text-[#14284b] mb-1">Carrier Distribution</h3>
              <p className="text-xs text-gray-400 mb-4">Total paid by carrier</p>
              {carrierChartData.length === 0 ? (
                <p className="text-xs text-gray-300 text-center py-16">No data</p>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={carrierChartData}
                      cx="50%" cy="50%"
                      innerRadius={55} outerRadius={88}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {carrierChartData.map((entry, i) => (
                        <Cell key={entry.name} fill={CARRIER_COLORS[i % CARRIER_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v) => [fmtTooltipValue(v), 'Total']}
                      contentStyle={{ fontSize: 11, borderRadius: 10, border: '1px solid #f0f0f0' }}
                    />
                    <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Claims by Year / Month */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow duration-200">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-sm font-bold text-[#14284b]">
                  Claims by {claimsViewMode === 'year' ? 'Year' : 'Month'}
                </h3>
                <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden text-[11px] font-semibold">
                  <button
                    onClick={() => setClaimsViewMode('year')}
                    className={`px-3 py-1 transition-colors ${claimsViewMode === 'year' ? 'bg-[#14284b] text-white' : 'text-gray-400 hover:text-[#14284b]'}`}
                  >
                    Year
                  </button>
                  <button
                    onClick={() => setClaimsViewMode('month')}
                    className={`px-3 py-1 transition-colors ${claimsViewMode === 'month' ? 'bg-[#14284b] text-white' : 'text-gray-400 hover:text-[#14284b]'}`}
                  >
                    Month
                  </button>
                </div>
              </div>
              <p className="text-xs text-gray-400 mb-4">
                Total claim amount per {claimsViewMode === 'year' ? 'year' : 'month'}
              </p>
              {claimsViewMode === 'year' ? (
                yearChartData.length === 0 ? (
                  <p className="text-xs text-gray-300 text-center py-16">No data</p>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={yearChartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="yearGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor="#14284b" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#14284b" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                      <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                      <YAxis
                        tickFormatter={v => fmtCompact(v)}
                        tick={{ fontSize: 11, fill: '#9ca3af' }}
                        axisLine={false} tickLine={false} width={62}
                      />
                      <Tooltip
                        formatter={(v) => [fmtTooltipValue(v), 'Total Paid']}
                        contentStyle={{ fontSize: 11, borderRadius: 10, border: '1px solid #f0f0f0' }}
                      />
                      <Area
                        type="monotone" dataKey="total"
                        stroke="#14284b" strokeWidth={2}
                        fill="url(#yearGrad)"
                        dot={{ r: 3, fill: '#14284b', strokeWidth: 0 }}
                        activeDot={{ r: 5, fill: '#14284b' }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )
              ) : loadingMonths ? (
                <div className="flex items-center justify-center py-16 text-gray-300">
                  <Loader2 size={20} className="animate-spin" />
                </div>
              ) : monthChartData.length === 0 ? (
                <p className="text-xs text-gray-300 text-center py-16">No data</p>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={monthChartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="monthGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#14284b" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#14284b" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={v => fmtCompact(v)}
                      tick={{ fontSize: 11, fill: '#9ca3af' }}
                      axisLine={false} tickLine={false} width={62}
                    />
                    <Tooltip
                      formatter={(v) => [fmtTooltipValue(v), 'Total Paid']}
                      contentStyle={{ fontSize: 11, borderRadius: 10, border: '1px solid #f0f0f0' }}
                    />
                    <Area
                      type="monotone" dataKey="total"
                      stroke="#14284b" strokeWidth={2}
                      fill="url(#monthGrad)"
                      dot={{ r: 3, fill: '#14284b', strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: '#14284b' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Row 2: Top Agents */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow duration-200">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                {selectedAgent && (
                  <button
                    onClick={() => setSelectedAgent(null)}
                    className="p-1 rounded-lg hover:bg-gray-100 transition-colors text-gray-400 hover:text-[#14284b]"
                    title="Back to all agents"
                  >
                    <ArrowLeft size={14} />
                  </button>
                )}
                <h3 className="text-sm font-bold text-[#14284b]">
                  {selectedAgent ?? 'Top Agents by Claim Amount'}
                </h3>
              </div>
              {selectedAgent && (
                <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Carrier Breakdown</span>
              )}
            </div>
            <p className="text-xs text-gray-400 mb-4">
              {selectedAgent ? 'Total claim amount per carrier' : 'Click an agent bar to see carrier breakdown'}
            </p>

            {selectedAgent ? (
              agentCarrierData.length === 0 ? (
                <p className="text-xs text-gray-300 text-center py-10">No carrier data</p>
              ) : (
                <ResponsiveContainer width="100%" height={agentCarrierData.length * 44 + 20}>
                  <BarChart data={agentCarrierData} layout="vertical" margin={{ top: 0, right: 24, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                    <XAxis
                      type="number"
                      tickFormatter={v => fmtCompact(v)}
                      tick={{ fontSize: 11, fill: '#9ca3af' }}
                      axisLine={false} tickLine={false}
                    />
                    <YAxis
                      type="category" dataKey="name"
                      tick={{ fontSize: 11, fill: '#374151' }}
                      axisLine={false} tickLine={false} width={110}
                    />
                    <Tooltip
                      formatter={(v) => [fmtTooltipValue(v), 'Total Paid']}
                      contentStyle={{ fontSize: 11, borderRadius: 10, border: '1px solid #f0f0f0' }}
                      cursor={{ fill: '#f9fafb' }}
                    />
                    <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={24}>
                      {agentCarrierData.map((d) => (
                        <Cell key={d.color} fill={d.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )
            ) : (
              topAgentChartData.length === 0 ? (
                <p className="text-xs text-gray-300 text-center py-10">No data</p>
              ) : (
                <ResponsiveContainer width="100%" height={topAgentChartData.length * 42 + 20}>
                  <BarChart
                    data={topAgentChartData} layout="vertical"
                    margin={{ top: 0, right: 24, left: 0, bottom: 0 }}
                    style={{ cursor: 'pointer' }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                    <XAxis
                      type="number"
                      tickFormatter={v => fmtCompact(v)}
                      tick={{ fontSize: 11, fill: '#9ca3af' }}
                      axisLine={false} tickLine={false}
                    />
                    <YAxis
                      type="category" dataKey="agent"
                      tick={{ fontSize: 11, fill: '#374151', cursor: 'pointer' }}
                      axisLine={false} tickLine={false} width={130}
                    />
                    <Tooltip
                      formatter={(v) => [fmtTooltipValue(v), 'Total Paid']}
                      contentStyle={{ fontSize: 11, borderRadius: 10, border: '1px solid #f0f0f0' }}
                      cursor={{ fill: '#f9fafb' }}
                    />
                    <Bar
                      dataKey="total"
                      radius={[0, 6, 6, 0]}
                      maxBarSize={24}
                      onClick={(_, index) => {
                        const row = topAgentChartData[index]
                        if (row) setSelectedAgent(row.agent)
                      }}
                    >
                      {topAgentChartData.map((entry, i) => (
                        <Cell
                          key={entry.agent}
                          fill={`hsl(${220 + i * 8}, 55%, ${28 + i * 4}%)`}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )
            )}
          </div>

        </div>
      )}

      {/* ── Agent Details ── */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-md transition-shadow duration-200">

            {/* toolbar */}
            <div className="flex flex-wrap items-center gap-3 px-6 py-4 border-b border-gray-50">
              <div className="shrink-0">
                <h2 className="text-sm font-bold text-[#14284b] uppercase tracking-wider">Agent Details</h2>
                <p className="text-xs text-gray-400 mt-0.5">Claims breakdown by agent</p>
              </div>
              <div className="flex-1" />
              <input
                type="text"
                placeholder="Search agent…"
                value={agentSearch}
                onChange={e => { setAgentSearch(e.target.value); setPage(1) }}
                className="text-xs text-gray-700 placeholder-gray-400 px-3 py-1.5 rounded-lg border border-[#14284b]/30 focus:outline-none focus:ring-2 focus:ring-[#14284b]/20 focus:border-[#14284b]/40 w-44 transition-colors"
              />
              <button
                onClick={() => setShowFilters(v => !v)}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                  showFilters || activeFilterCount > 0
                    ? 'border-[#14284b]/30 bg-[#14284b]/5 text-[#14284b]'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                <SlidersHorizontal size={13} />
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-400 hover:bg-red-50 border border-red-100 transition-all"
                >
                  <X size={12} />
                  Clear
                </button>
              )}
            </div>

            {/* advanced filter panel */}
            {showFilters && (
              <div className="px-6 py-5 border-b border-gray-100 bg-gray-50/50 space-y-4">

                {refDataError && (
                  <p className="text-xs text-amber-600 bg-amber-50 border border-amber-100 px-3 py-2 rounded-lg">{refDataError}</p>
                )}

                {/* dropdowns */}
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
                    <label className={lblCls}>Zip Code</label>
                    <input type="text" placeholder="Any" value={filters.zip_code} onChange={setFilter('zip_code')} className={inpCls} />
                  </div>
                  <div>
                    <label className={lblCls}>LOB Date</label>
                    <input type="date" value={filters.lob_date} onChange={setFilter('lob_date')} className={inpCls} />
                  </div>
                </div>

                {/* range sliders */}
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

            {/* body */}
            {loadingAgents ? (
              <div className="flex items-center justify-center py-14">
                <Loader2 size={22} className="animate-spin text-[#14284b]" />
              </div>
            ) : agentError ? (
              <div className="flex items-center justify-center py-10 text-sm text-gray-400">{agentError}</div>
            ) : (
              <>
                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="bg-gray-50/80">
                      {agentTableColumns.map(({ label, col, align, px }) => (
                        <th
                          key={col}
                          scope="col"
                          onClick={() => handleAgentSort(col)}
                          className={`text-${align} ${px} py-2.5 font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap cursor-pointer select-none hover:text-[#14284b] transition-colors`}
                        >
                          <span className={`inline-flex items-center gap-1 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
                            {label}
                            {agentSortBy === col
                              ? agentSortDir === 'asc'
                                ? <ArrowUp size={10} className="text-[#14284b]" />
                                : <ArrowDown size={10} className="text-[#14284b]" />
                              : <ArrowUpDown size={10} className="text-gray-300" />
                            }
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {agentTablePagedRows.length === 0 ? (
                      <tr>
                        <td colSpan={agentTableColumns.length} className="px-6 py-10 text-center text-gray-400">
                          No data{q ? ` matching "${agentSearch}"` : activeFilterCount > 0 ? ' for the selected filters' : ''}.
                        </td>
                      </tr>
                    ) : agentTablePagedRows.map((row, i) => (
                      <tr key={`${row.agent_name}-${row.year}-${i}`} className="border-t border-gray-50 hover:bg-gray-50/60 transition-colors duration-100">
                        <td className="pl-5 pr-2 py-2 font-semibold text-gray-800 whitespace-nowrap">{row.agent_name}</td>
                        <td className="pl-2 pr-3 py-2 text-right font-semibold text-[#14284b] whitespace-nowrap">{fmtCompact(row.avg_claim_amount)}</td>
                        <td className="px-3 py-2 text-right font-medium text-gray-700 whitespace-nowrap">{fmtCompact(row.total_claim_amount)}</td>
                        {displayCarriers.map(c => (
                          <td key={c.id} className="px-3 py-2 text-right text-gray-600 whitespace-nowrap">{fmtCompact(row.carrier_totals[c.title] ?? 0)}</td>
                        ))}
                        <td className="pl-3 pr-5 py-2 text-right text-gray-400 font-medium whitespace-nowrap">{row.year}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* pagination */}
                {agentTableTotalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-gray-50">
                    <span className="text-[11px] text-gray-400">
                      {(agentTableSafePage - 1) * PAGE_SIZE + 1}–{Math.min(agentTableSafePage * PAGE_SIZE, agentTableTotalRows)} of {agentTableTotalRows}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={agentTableSafePage === 1}
                        className="px-2 py-1 text-[11px] rounded border border-gray-200 text-gray-500 disabled:opacity-30 hover:bg-gray-50 transition-colors"
                      >
                        ‹
                      </button>
                      {agentTablePageNums.map((n, i) =>
                        n === '…' ? (
                          <span key={`ellipsis-${i}`} className="px-1 text-[11px] text-gray-400">…</span>
                        ) : (
                          <button
                            key={n}
                            onClick={() => setPage(n as number)}
                            className={[
                              'w-6 h-6 text-[11px] rounded border transition-colors',
                              n === agentTableSafePage
                                ? 'bg-[#14284b] text-white border-[#14284b]'
                                : 'border-gray-200 text-gray-600 hover:bg-gray-50',
                            ].join(' ')}
                          >
                            {n}
                          </button>
                        )
                      )}
                      <button
                        onClick={() => setPage(p => Math.min(agentTableTotalPages, p + 1))}
                        disabled={agentTableSafePage === agentTableTotalPages}
                        className="px-2 py-1 text-[11px] rounded border border-gray-200 text-gray-500 disabled:opacity-30 hover:bg-gray-50 transition-colors"
                      >
                        ›
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

    </div>
  )
}
