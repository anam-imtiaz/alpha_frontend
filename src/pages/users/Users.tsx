import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import {
  Users, UserPlus, UserCheck, UserX,
  Search, Pencil, Trash2, ChevronLeft, ChevronRight, Download,
  ArrowUpDown, ArrowUp, ArrowDown,
} from 'lucide-react'
import { userService } from '../../services/userService'
import type { User } from '../../types/user'
import DeleteModal from '../../components/ui/DeleteModal'
import { buildPageButtons } from '../../lib/pagination'

const PAGE_SIZE = 10

const statusDisplay = (active: boolean) => active
  ? { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', label: 'Active' }
  : { bg: 'bg-gray-100',  text: 'text-gray-500',    dot: 'bg-gray-400',    label: 'Inactive' }

const avatarColors = [
  'bg-[#14284b]', 'bg-sky-600', 'bg-emerald-600',
  'bg-violet-600', 'bg-rose-600', 'bg-amber-500',
]

export default function UsersPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  const [users, setUsers] = useState<User[]>([])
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

  const [stats, setStats] = useState<{ total: number; active: number; inactive: number } | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<User | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const closeDeleteModal = useCallback(() => { setDeleteTarget(null); setDeleteError(null) }, [])

  // Debounce search
  useEffect(() => {
    if (search === searchInput) return
    const t = setTimeout(() => { setSearch(searchInput); setPage(1) }, 400)
    return () => clearTimeout(t)
  }, [searchInput, search])

  // Reset page on filter change
  const prevStatusFilter = useRef(statusFilter)
  useEffect(() => {
    if (prevStatusFilter.current === statusFilter) return
    prevStatusFilter.current = statusFilter
    setPage(1)
  }, [statusFilter])

  // Fetch users
  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    userService
      .list({
        page,
        search: search || undefined,
        status: statusFilter || undefined,
        sort_by: sortBy || undefined,
        sort_dir: sortBy ? sortDir : undefined,
      })
      .then(res => {
        if (active) { setUsers(res.data); setTotal(res.total); setLastPage(res.last_page) }
      })
      .catch(() => { if (active) setError('Failed to load users. Please try again.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [page, search, statusFilter, sortBy, sortDir, fetchKey])

  useEffect(() => {
    userService.stats().then(setStats).catch(() => {})
  }, [fetchKey])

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
    setExportError(null)
    try {
      const blob = await userService.export({ search: search || undefined, status: statusFilter || undefined })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'users.csv'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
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
      await userService.remove(deleteTarget.id)
      setDeleteTarget(null)
      refresh()
    } catch {
      setDeleteError('Could not delete this user. They may be referenced by other records.')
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

  const sortableTh = (label: string, col: string, align: 'left' | 'right' = 'left') =>
    <th
      scope="col"
      onClick={() => handleSort(col)}
      className={`text-${align} px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap cursor-pointer select-none hover:text-gray-600 transition-colors`}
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
          <h1 className="text-xl font-bold text-[#14284b] tracking-tight">User Management</h1>
          <p className="text-xs text-gray-400 mt-0.5">Manage accounts and permissions</p>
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
              onClick={() => navigate('/users/create', { state: { from: `${location.pathname}${location.search}` } })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#14284b] text-white text-sm font-semibold hover:bg-[#1a3362] active:scale-95 transition-all shadow-sm"
            >
              <UserPlus size={15} />
              Add User
            </button>
          </div>
          {exportError && <p className="text-xs text-red-500">{exportError}</p>}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: 'Total Users',
            value: stats?.total,
            icon: <Users size={18} className="text-[#14284b]" />,
            bg: 'bg-[#eef1f7]',
            text: 'text-[#14284b]',
          },
          {
            label: 'Active Users',
            value: stats?.active,
            icon: <UserCheck size={18} className="text-emerald-600" />,
            bg: 'bg-emerald-50',
            text: 'text-emerald-700',
          },
          {
            label: 'Inactive Users',
            value: stats?.inactive,
            icon: <UserX size={18} className="text-gray-400" />,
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
                {stats == null ? <span className="inline-block w-8 h-5 bg-gray-100 rounded animate-pulse" /> : card.value}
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
              placeholder="Search by name, username or email…"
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
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <Users size={32} className="mb-3 text-gray-200" />
            <p className="text-sm">No users found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead>
                <tr className="bg-gray-50/80">
                  {sortableTh('ID', 'id')}
                  {sortableTh('Name', 'first_name')}
                  {sortableTh('Username', 'username')}
                  {sortableTh('Email', 'email')}
                  {sortableTh('Status', 'status')}
                  {sortableTh('Joined', 'created_at')}
                  <th scope="col" className="text-right px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const sc = statusDisplay(u.status)
                  return (
                    <tr key={u.id} className="border-t border-gray-50 hover:bg-gray-50/60 transition-colors duration-100 cursor-default">
                      <td className="px-5 py-3.5 text-xs font-mono font-semibold text-gray-400">#{u.id}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-7 h-7 rounded-full ${avatarColors[u.id % avatarColors.length]} flex items-center justify-center text-[11px] font-bold text-white shrink-0`}>
                            {u.first_name[0]?.toUpperCase() ?? '?'}
                          </div>
                          <span className="font-semibold text-gray-800 whitespace-nowrap">{u.first_name} {u.last_name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-gray-500 font-mono whitespace-nowrap">{u.username}</td>
                      <td className="px-5 py-3.5 text-xs text-gray-500 whitespace-nowrap">{u.email}</td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${sc.bg} ${sc.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                          {sc.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-gray-400 whitespace-nowrap">
                        {new Date(u.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => navigate(`/users/${u.id}/edit`, { state: { from: `${location.pathname}${location.search}` } })}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-[#14284b] hover:bg-[#e8edf5] transition-all"
                            title="Edit user"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(u)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
                            title="Delete user"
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
        title="Delete User"
        itemName={deleteTarget ? `${deleteTarget.first_name} ${deleteTarget.last_name}` : ''}
        deleting={deleting}
        error={deleteError}
        onClose={() => { closeDeleteModal(); setDeleteError(null) }}
        onConfirm={handleDelete}
      />

    </div>
  )
}
