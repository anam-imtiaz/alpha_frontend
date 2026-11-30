import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Page, Route } from '@playwright/test'

const dirname = path.dirname(fileURLToPath(import.meta.url))

function readApiUrl(): string {
  const envPath = path.resolve(dirname, '../../.env')
  const text = fs.readFileSync(envPath, 'utf-8')
  const match = text.match(/^VITE_API_URL=(.+)$/m)
  if (!match) throw new Error('VITE_API_URL not found in .env')
  return match[1].trim().replace(/\/$/, '')
}

export const API_URL = readApiUrl()

export const AUTH_USER = { name: 'Jane Admin', email: 'jane.admin@alphaomega.com', role: 'Administrator' }
export const AUTH_TOKEN = 'e2e-test-token'
export const VALID_USERNAME = 'jane.admin'
export const VALID_PASSWORD = 'CorrectHorse123!'

// ---------- Reference-data (policies / carriers / claim-types) ----------

export interface RefRow {
  id: number
  title: string
  status: boolean
  created_at: string
  sort_order?: number | null
}

export function seedPolicies(): RefRow[] {
  return [
    { id: 1, title: 'Auto Insurance', status: true, created_at: '2024-01-05T10:00:00Z' },
    { id: 2, title: 'Home Insurance', status: true, created_at: '2024-02-10T10:00:00Z' },
    { id: 3, title: 'Renters Insurance', status: true, created_at: '2024-03-11T10:00:00Z' },
    { id: 4, title: 'Umbrella Insurance', status: false, created_at: '2024-04-02T10:00:00Z' },
    { id: 5, title: 'Other', status: true, created_at: '2024-05-20T10:00:00Z' },
  ]
}

export function seedCarriers(): RefRow[] {
  return [
    { id: 1, title: 'Mercury', status: true, created_at: '2024-01-05T10:00:00Z', sort_order: 1 },
    { id: 2, title: 'Progressive', status: true, created_at: '2024-02-10T10:00:00Z', sort_order: 2 },
    { id: 3, title: 'Safeco', status: true, created_at: '2024-03-11T10:00:00Z', sort_order: 3 },
    { id: 4, title: 'Travelers', status: false, created_at: '2024-04-02T10:00:00Z', sort_order: 4 },
    { id: 5, title: 'Other', status: true, created_at: '2024-05-20T10:00:00Z', sort_order: 99 },
  ]
}

export function seedClaimTypes(): RefRow[] {
  return [
    { id: 1, title: 'Collision', status: true, created_at: '2024-01-05T10:00:00Z' },
    { id: 2, title: 'Theft', status: true, created_at: '2024-02-10T10:00:00Z' },
    { id: 3, title: 'Water Damage', status: false, created_at: '2024-03-11T10:00:00Z' },
    { id: 4, title: 'Other', status: true, created_at: '2024-04-20T10:00:00Z' },
  ]
}

export interface UserRow {
  id: number
  first_name: string
  last_name: string
  username: string
  email: string
  status: boolean
  created_at: string
}

export function seedUsers(): UserRow[] {
  return [
    { id: 1, first_name: 'Jane', last_name: 'Admin', username: 'jane.admin', email: 'jane.admin@alphaomega.com', status: true, created_at: '2024-01-01T10:00:00Z' },
    { id: 2, first_name: 'Mark', last_name: 'Reyes', username: 'mreyes', email: 'mark.reyes@alphaomega.com', status: true, created_at: '2024-02-14T10:00:00Z' },
    { id: 3, first_name: 'Priya', last_name: 'Nair', username: 'pnair', email: 'priya.nair@alphaomega.com', status: false, created_at: '2024-03-09T10:00:00Z' },
  ]
}

export interface ClaimRow {
  id: number
  claim_number: string
  agent_name: string
  insured_name: string
  policy_number: string
  date_of_loss: string
  carrier: string
  policy_type: string
  lob_date: string
  multi_mono_line: string
  claim_type: string
  type_of_claim_details: string
  zip_code: string
  premium: string
  paid: string
  status: number
  created_at: string
  age_of_driver?: string
  telematics?: string
  age_of_home?: string
  age_of_roof?: string
}

export function seedClaims(): ClaimRow[] {
  return [
    { id: 1, claim_number: 'CLM-1001', agent_name: 'Alex Carter', insured_name: 'Robert Kim', policy_number: 'POL-2024-00111', date_of_loss: '2024-01-15', carrier: 'Mercury', policy_type: 'Auto Insurance', lob_date: '2024-01-01', multi_mono_line: 'Mono', claim_type: 'Collision', type_of_claim_details: 'Rear-end collision', zip_code: '90210', premium: '1200.00', paid: '3400.00', status: 1, created_at: '2024-01-16T10:00:00Z', age_of_driver: '34', telematics: '1' },
    { id: 2, claim_number: 'CLM-1002', agent_name: 'Alex Carter', insured_name: 'Maria Lopez', policy_number: 'POL-2024-00112', date_of_loss: '2024-02-02', carrier: 'Progressive', policy_type: 'Home Insurance', lob_date: '2024-02-01', multi_mono_line: 'Multi', claim_type: 'Water Damage', type_of_claim_details: 'Pipe burst', zip_code: '10001', premium: '900.00', paid: '5200.00', status: 0, created_at: '2024-02-03T10:00:00Z', age_of_home: '20', age_of_roof: '10' },
    { id: 3, claim_number: 'CLM-1003', agent_name: 'Dana Wells', insured_name: 'Sam Patel', policy_number: 'POL-2024-00113', date_of_loss: '2024-03-11', carrier: 'Safeco', policy_type: 'Renters Insurance', lob_date: '2024-03-01', multi_mono_line: 'Mono', claim_type: 'Theft', type_of_claim_details: 'Break-in', zip_code: '60601', premium: '400.00', paid: '1500.00', status: 1, created_at: '2024-03-12T10:00:00Z' },
  ]
}

export interface AgentRow {
  agent_name: string
  total: number
  open: number
  closed: number
  total_premium: number
  total_paid: number
}

export function seedAgents(): AgentRow[] {
  return [
    { agent_name: 'Alex Carter', total: 2, open: 1, closed: 1, total_premium: 2100, total_paid: 8600 },
    { agent_name: 'Dana Wells', total: 1, open: 1, closed: 0, total_premium: 400, total_paid: 1500 },
  ]
}

// ---------- generic query helpers ----------

function parseQuery(url: string): URLSearchParams {
  return new URL(url).searchParams
}

function applySearch<T>(rows: T[], term: string | null, fields: string[]): T[] {
  if (!term) return rows
  const needle = term.toLowerCase()
  return rows.filter(row => fields.some(f => String((row as Record<string, unknown>)[f] ?? '').toLowerCase().includes(needle)))
}

function applySort<T>(rows: T[], sortBy: string | null, sortDir: string | null): T[] {
  if (!sortBy) return rows
  const dir = sortDir === 'desc' ? -1 : 1
  return [...rows].sort((a, b) => {
    const av = (a as Record<string, unknown>)[sortBy]
    const bv = (b as Record<string, unknown>)[sortBy]
    if (av == null && bv == null) return 0
    if (av == null) return -1 * dir
    if (bv == null) return 1 * dir
    if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir
    return String(av).localeCompare(String(bv)) * dir
  })
}

function paginate<T>(rows: T[], page: number, perPage: number) {
  const total = rows.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const start = (page - 1) * perPage
  return {
    data: rows.slice(start, start + perPage),
    total,
    per_page: perPage,
    current_page: page,
    last_page: lastPage,
  }
}

function statsFor(rows: RefRow[]) {
  return {
    total: rows.length,
    active: rows.filter(r => r.status).length,
    inactive: rows.filter(r => !r.status).length,
  }
}

async function json(route: Route, body: unknown, status = 200) {
  await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
}

async function csv(route: Route, filename: string) {
  await route.fulfill({
    status: 200,
    contentType: 'text/csv',
    headers: { 'Content-Disposition': `attachment; filename="${filename}"` },
    body: 'id,title,status\n1,Sample,Active\n',
  })
}

// ---------- MockServer ----------

export class MockServer {
  users: UserRow[]
  policies: RefRow[]
  carriers: RefRow[]
  claimTypes: RefRow[]
  claims: ClaimRow[]
  agents: AgentRow[]
  loggedIn = false
  nextRefId = 1000
  nextClaimId = 9000
  nextUserId = 9000
  forcedLoginError: { status: number; body: unknown } | null = null
  forcedListError: { pathIncludes: string; status: number; body: unknown } | null = null

  constructor() {
    this.users = seedUsers()
    this.policies = seedPolicies()
    this.carriers = seedCarriers()
    this.claimTypes = seedClaimTypes()
    this.claims = seedClaims()
    this.agents = seedAgents()
  }

  async install(page: Page) {
    await page.route(`${API_URL}/**`, route => this.handle(route))
  }

  private async handle(route: Route) {
    const req = route.request()
    const url = new URL(req.url())
    const pathname = url.pathname.replace(/\/+$/, '')
    const method = req.method()

    try {
      if (this.forcedListError && pathname.includes(this.forcedListError.pathIncludes)) {
        return json(route, this.forcedListError.body, this.forcedListError.status)
      }

      // ---- auth ----
      if (pathname.endsWith('/login') && method === 'POST') return this.handleLogin(route)
      if (pathname.endsWith('/forgot-password') && method === 'POST') return json(route, { message: 'Reset code sent.' })
      if (pathname.endsWith('/verify-reset-token') && method === 'POST') return this.handleVerifyOtp(route)
      if (pathname.endsWith('/reset-password') && method === 'POST') return json(route, { message: 'Password has been reset.' })
      if (pathname.endsWith('/me') && method === 'GET') {
        return json(route, { user: { first_name: 'Jane', last_name: 'Admin', email: AUTH_USER.email, name: AUTH_USER.name, role: AUTH_USER.role } })
      }
      if (pathname.endsWith('/profile') && method === 'PUT') return this.handleProfileUpdate(route)
      if (pathname.endsWith('/profile/password') && method === 'PUT') return this.handlePasswordUpdate(route)

      // ---- users ----
      if (/\/users\/export$/.test(pathname) && method === 'GET') return csv(route, 'users.csv')
      if (/\/users\/\d+$/.test(pathname)) return this.handleUserItem(route, pathname, method)
      if (pathname.endsWith('/users') && method === 'GET') return this.handleUserList(route, url)
      if (pathname.endsWith('/users') && method === 'POST') return this.handleUserCreate(route)

      // ---- reference data: policies / carriers / claim-types ----
      const refMatch = pathname.match(/\/(policies|carriers|claim-types)(\/(\d+|export))?$/)
      if (refMatch) return this.handleRef(route, url, method, refMatch[1] as 'policies' | 'carriers' | 'claim-types', refMatch[3])

      // ---- claims ----
      if (/\/claims\/export$/.test(pathname) && method === 'GET') return csv(route, 'claims.csv')
      if (/\/claims\/\d+$/.test(pathname)) return this.handleClaimItem(route, pathname, method)
      if (pathname.endsWith('/claims') && method === 'GET') return this.handleClaimList(route, url)
      if (pathname.endsWith('/claims') && method === 'POST') return this.handleClaimCreate(route)

      // ---- agents ----
      if (pathname.endsWith('/agents') && method === 'GET') return this.handleAgentList(route, url)

      // ---- dashboard stats ----
      if (pathname.endsWith('/stats/claim-summary')) return this.handleClaimSummary(route)
      if (pathname.endsWith('/stats/claims-by-month')) return json(route, { data: [{ month: 1, total_claim_amount: 4600 }, { month: 2, total_claim_amount: 5200 }] })
      if (pathname.endsWith('/stats/carrier-by-agent')) return json(route, { data: this.agentYearBreakdown() })
      if (pathname.endsWith('/stats/carrier-by-agent/export/excel')) return route.fulfill({ status: 200, contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', body: Buffer.from('excel') })
      if (pathname.endsWith('/stats/carrier-by-agent/export/pdf')) return route.fulfill({ status: 200, contentType: 'application/pdf', body: Buffer.from('%PDF-1.4') })

      return json(route, { message: 'Not found in mock server: ' + pathname }, 404)
    } catch (err) {
      return json(route, { message: `Mock server error: ${(err as Error).message}` }, 500)
    }
  }

  // ----- auth -----

  private async handleLogin(route: Route) {
    if (this.forcedLoginError) return json(route, this.forcedLoginError.body, this.forcedLoginError.status)
    const body = route.request().postDataJSON() as { username: string; password: string }
    if (body.username !== VALID_USERNAME || body.password !== VALID_PASSWORD) {
      return json(route, { message: 'Invalid username or password.' }, 401)
    }
    this.loggedIn = true
    return json(route, { token: AUTH_TOKEN, user: { name: AUTH_USER.name, email: AUTH_USER.email, role: AUTH_USER.role } })
  }

  private async handleVerifyOtp(route: Route) {
    const body = route.request().postDataJSON() as { token: string }
    if (body.token !== '123456') return json(route, { message: 'Invalid or expired code.' }, 422)
    return json(route, { message: 'Code verified.' })
  }

  private async handleProfileUpdate(route: Route) {
    const body = route.request().postDataJSON() as { first_name: string; email: string }
    if (body.email === 'taken@alphaomega.com') return json(route, { errors: { email: ['This email is already in use.'] } }, 422)
    return json(route, { user: body })
  }

  private async handlePasswordUpdate(route: Route) {
    const body = route.request().postDataJSON() as { current_password: string }
    if (body.current_password !== VALID_PASSWORD) return json(route, { message: 'Current password is incorrect.' }, 422)
    return json(route, { message: 'Password changed successfully.' })
  }

  // ----- users -----

  private async handleUserList(route: Route, url: URL) {
    const q = url.searchParams
    const perPage = Number(q.get('per_page') ?? 10)
    let rows = [...this.users]
    rows = applySearch(rows, q.get('search'), ['first_name', 'last_name', 'username', 'email'])
    const status = q.get('status')
    if (status === '1') rows = rows.filter(r => r.status)
    if (status === '0') rows = rows.filter(r => !r.status)
    rows = applySort(rows, q.get('sort_by'), q.get('sort_dir'))
    const page = Number(q.get('page') ?? 1)
    return json(route, paginate(rows, page, perPage))
  }

  private async handleUserCreate(route: Route) {
    const body = route.request().postDataJSON() as Partial<UserRow> & { username: string; email: string }
    if (this.users.some(u => u.username === body.username)) {
      return json(route, { errors: { username: ['This username is already taken.'] } }, 422)
    }
    if (this.users.some(u => u.email === body.email)) {
      return json(route, { errors: { email: ['This email is already registered.'] } }, 422)
    }
    const row: UserRow = {
      id: this.nextUserId++,
      first_name: body.first_name ?? '',
      last_name: body.last_name ?? '',
      username: body.username,
      email: body.email,
      status: body.status ?? true,
      created_at: new Date().toISOString(),
    }
    this.users.push(row)
    return json(route, { user: row }, 201)
  }

  private async handleUserItem(route: Route, pathname: string, method: string) {
    const id = Number(pathname.split('/').pop())
    const idx = this.users.findIndex(u => u.id === id)
    if (method === 'GET') {
      if (idx === -1) return json(route, { message: 'User not found.' }, 404)
      return json(route, { user: this.users[idx] })
    }
    if (method === 'PUT') {
      if (idx === -1) return json(route, { message: 'User not found.' }, 404)
      const body = route.request().postDataJSON() as Partial<UserRow>
      if (body.username && this.users.some(u => u.id !== id && u.username === body.username)) {
        return json(route, { errors: { username: ['This username is already taken.'] } }, 422)
      }
      if (body.email && this.users.some(u => u.id !== id && u.email === body.email)) {
        return json(route, { errors: { email: ['This email is already registered.'] } }, 422)
      }
      this.users[idx] = { ...this.users[idx], ...body }
      return json(route, { user: this.users[idx] })
    }
    if (method === 'DELETE') {
      if (idx === -1) return json(route, { message: 'User not found.' }, 404)
      this.users.splice(idx, 1)
      return json(route, { message: 'Deleted.' })
    }
    return json(route, { message: 'Unsupported method' }, 405)
  }

  // ----- reference data (policies / carriers / claim-types) -----

  private collectionFor(entity: 'policies' | 'carriers' | 'claim-types'): RefRow[] {
    if (entity === 'policies') return this.policies
    if (entity === 'carriers') return this.carriers
    return this.claimTypes
  }

  private singularKey(entity: 'policies' | 'carriers' | 'claim-types'): string {
    if (entity === 'policies') return 'policy'
    if (entity === 'carriers') return 'carrier'
    return 'claim_type'
  }

  private async handleRef(route: Route, url: URL, method: string, entity: 'policies' | 'carriers' | 'claim-types', tail?: string) {
    const collection = this.collectionFor(entity)
    const key = this.singularKey(entity)

    if (tail === 'export' && method === 'GET') return csv(route, `${entity}.csv`)

    if (tail && /^\d+$/.test(tail)) {
      const id = Number(tail)
      const idx = collection.findIndex(r => r.id === id)
      if (method === 'GET') {
        if (idx === -1) return json(route, { message: 'Not found.' }, 404)
        return json(route, { [key]: collection[idx] })
      }
      if (method === 'PUT') {
        if (idx === -1) return json(route, { message: 'Not found.' }, 404)
        const body = route.request().postDataJSON() as Partial<RefRow>
        if (body.title && collection.some(r => r.id !== id && r.title.toLowerCase() === body.title!.trim().toLowerCase())) {
          return json(route, { errors: { title: ['This title already exists.'] } }, 422)
        }
        collection[idx] = { ...collection[idx], ...body }
        return json(route, { [key]: collection[idx] })
      }
      if (method === 'DELETE') {
        if (idx === -1) return json(route, { message: 'Not found.' }, 404)
        collection.splice(idx, 1)
        return json(route, { message: 'Deleted.' })
      }
      return json(route, { message: 'Unsupported method' }, 405)
    }

    if (method === 'GET') {
      const q = url.searchParams
      if (q.get('all') === 'true') return json(route, collection)
      let rows = [...collection]
      rows = applySearch(rows, q.get('search'), ['title'])
      const status = q.get('status')
      if (status === '1') rows = rows.filter(r => r.status)
      if (status === '0') rows = rows.filter(r => !r.status)
      rows = applySort(rows, q.get('sort_by'), q.get('sort_dir'))
      const page = Number(q.get('page') ?? 1)
      const perPage = Number(q.get('per_page') ?? 10)
      return json(route, { stats: statsFor(collection), data: paginate(rows, page, perPage) })
    }

    if (method === 'POST') {
      const body = route.request().postDataJSON() as Partial<RefRow>
      if (!body.title || !body.title.trim()) return json(route, { errors: { title: ['Title is required.'] } }, 422)
      if (collection.some(r => r.title.toLowerCase() === body.title!.toLowerCase())) {
        return json(route, { errors: { title: ['This title already exists.'] } }, 422)
      }
      const row: RefRow = {
        id: this.nextRefId++,
        title: body.title,
        status: body.status ?? true,
        created_at: new Date().toISOString(),
        ...(entity === 'carriers' ? { sort_order: body.sort_order != null ? Number(body.sort_order) : null } : {}),
      }
      collection.push(row)
      return json(route, { [key]: row }, 201)
    }

    return json(route, { message: 'Unsupported method' }, 405)
  }

  // ----- claims -----

  private async handleClaimList(route: Route, url: URL) {
    const q = url.searchParams
    if (q.get('all') === 'true') return json(route, this.claims)
    let rows = [...this.claims]
    rows = applySearch(rows, q.get('search'), ['claim_number', 'agent_name', 'insured_name'])
    const status = q.get('status')
    if (status) rows = rows.filter(r => String(r.status) === status)
    const carrierId = q.get('carrier')
    if (carrierId) {
      const carrierTitle = this.carriers.find(c => c.id.toString() === carrierId)?.title
      rows = rows.filter(r => r.carrier === carrierTitle)
    }
    const policyTypeId = q.get('policy_type')
    if (policyTypeId) {
      const policyTitle = this.policies.find(p => p.id.toString() === policyTypeId)?.title
      rows = rows.filter(r => r.policy_type === policyTitle)
    }
    const claimTypeId = q.get('claim_type')
    if (claimTypeId) {
      const claimTypeTitle = this.claimTypes.find(ct => ct.id.toString() === claimTypeId)?.title
      rows = rows.filter(r => r.claim_type === claimTypeTitle)
    }
    const multiMono = q.get('multi_mono_line')
    if (multiMono) rows = rows.filter(r => r.multi_mono_line === multiMono)
    const telematics = q.get('telematics')
    if (telematics) rows = rows.filter(r => r.telematics === (telematics === 'Yes' ? '1' : '0'))
    const zip = q.get('zip_code')
    if (zip) rows = rows.filter(r => r.zip_code === zip)
    const agentName = q.get('agent_name')
    if (agentName) rows = rows.filter(r => r.agent_name.toLowerCase().includes(agentName.toLowerCase()))
    rows = applySort(rows, q.get('sort_by'), q.get('sort_dir'))
    const page = Number(q.get('page') ?? 1)
    const perPage = Number(q.get('per_page') ?? 10)
    const paged = paginate(rows, page, perPage)
    const stats = {
      total_claims: this.claims.length,
      open_claims: this.claims.filter(c => c.status === 1).length,
      closed_claims: this.claims.filter(c => c.status === 0).length,
      total_paid: this.claims.reduce((s, c) => s + Number(c.paid), 0),
      avg_claim: this.claims.length ? this.claims.reduce((s, c) => s + Number(c.paid), 0) / this.claims.length : 0,
    }
    return json(route, { claims: paged, stats })
  }

  private async handleClaimCreate(route: Route) {
    const body = route.request().postDataJSON() as Record<string, string>
    if (this.claims.some(c => c.claim_number === body.claim_number)) {
      return json(route, { errors: { claim_number: ['This claim number already exists.'] } }, 422)
    }
    const carrier = this.carriers.find(c => c.id.toString() === body.carrier_id)
    const policy = this.policies.find(p => p.id.toString() === body.policy_id)
    const claimType = this.claimTypes.find(ct => ct.id.toString() === body.claim_type_id)
    const row: ClaimRow = {
      id: this.nextClaimId++,
      claim_number: body.claim_number,
      agent_name: body.agent_name,
      insured_name: body.insured_name,
      policy_number: body.policy_number,
      date_of_loss: body.date_of_loss,
      carrier: carrier?.title === 'Other' ? body.carrier_other : carrier?.title ?? '',
      policy_type: policy?.title === 'Other' ? body.policy_other : policy?.title ?? '',
      lob_date: body.date_of_lob,
      multi_mono_line: body.line,
      claim_type: claimType?.title === 'Other' ? body.claim_type_other : claimType?.title ?? '',
      type_of_claim_details: body.claim_type_details ?? '',
      zip_code: body.zip_code,
      premium: body.premium,
      paid: body.paid,
      status: Number(body.status),
      created_at: new Date().toISOString(),
      age_of_driver: body.driver_age,
      telematics: body.telematics,
      age_of_home: body.home_age,
      age_of_roof: body.roof_age,
    }
    this.claims.push(row)
    return json(route, { claim: row }, 201)
  }

  private async handleClaimItem(route: Route, pathname: string, method: string) {
    const id = Number(pathname.split('/').pop())
    const idx = this.claims.findIndex(c => c.id === id)
    if (method === 'GET') {
      if (idx === -1) return json(route, { message: 'Claim not found.' }, 404)
      return json(route, { claim: this.claims[idx] })
    }
    if (method === 'PUT') {
      if (idx === -1) return json(route, { message: 'Claim not found.' }, 404)
      const body = route.request().postDataJSON() as Record<string, string>
      if (body.claim_number && this.claims.some(c => c.id !== id && c.claim_number === body.claim_number)) {
        return json(route, { errors: { claim_number: ['This claim number already exists.'] } }, 422)
      }
      this.claims[idx] = { ...this.claims[idx], ...body, status: body.status ? Number(body.status) : this.claims[idx].status }
      return json(route, { claim: this.claims[idx] })
    }
    if (method === 'DELETE') {
      if (idx === -1) return json(route, { message: 'Claim not found.' }, 404)
      this.claims.splice(idx, 1)
      return json(route, { message: 'Deleted.' })
    }
    return json(route, { message: 'Unsupported method' }, 405)
  }

  // ----- agents -----

  private async handleAgentList(route: Route, url: URL) {
    const q = url.searchParams
    let rows = [...this.agents]
    rows = applySearch(rows, q.get('search'), ['agent_name'])
    const page = Number(q.get('page') ?? 1)
    const perPage = Number(q.get('per_page') ?? 10)
    return json(route, paginate(rows, page, perPage))
  }

  // ----- dashboard stats -----

  private async handleClaimSummary(route: Route) {
    const totalPaid = this.claims.reduce((s, c) => s + Number(c.paid), 0)
    return json(route, {
      data: {
        total_claims: this.claims.length,
        avg_claim_amount: this.claims.length ? totalPaid / this.claims.length : null,
        total_claim_amount: totalPaid,
        carrier_totals: this.claims.reduce((acc: Record<string, number>, c) => {
          acc[c.carrier] = (acc[c.carrier] ?? 0) + Number(c.paid)
          return acc
        }, {}),
      },
    })
  }

  private agentYearBreakdown() {
    return this.agents.map(a => {
      const agentClaims = this.claims.filter(c => c.agent_name === a.agent_name)
      const carrier_totals = agentClaims.reduce((acc: Record<string, number>, c) => {
        acc[c.carrier] = (acc[c.carrier] ?? 0) + Number(c.paid)
        return acc
      }, {})
      return {
        agent_name: a.agent_name,
        years: [{ year: 2024, avg_claim_amount: a.total_paid / Math.max(1, a.total), total_claim_amount: a.total_paid, carrier_totals }],
      }
    })
  }
}
