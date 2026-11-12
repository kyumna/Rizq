import type { AuthResult, Dashboard, MonthDetail, Page, Txn, User, ZakatRecord, ZakatStatus } from './types'

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1').replace(/\/$/, '')
const TOKEN_KEY = 'rizq_token'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export const auth = {
  get(): string | null {
    try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
  },
  set(token: string) {
    try { localStorage.setItem(TOKEN_KEY, token) } catch { /* private mode */ }
  },
  clear() {
    try { localStorage.removeItem(TOKEN_KEY) } catch { /* ignore */ }
  },
}

type Envelope<T> = { success: boolean; message: string; data: T }

async function request<T>(path: string, init: RequestInit & { json?: unknown; raw?: boolean } = {}): Promise<T> {
  const headers = new Headers(init.headers)
  const token = auth.get()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (init.json !== undefined) {
    headers.set('Content-Type', 'application/json')
    init.body = JSON.stringify(init.json)
  }
  let res: Response
  try {
    res = await fetch(API_URL + path, { ...init, headers })
  } catch {
    throw new ApiError('Cannot reach the server. It may be waking up, please try again in a few seconds.', 0)
  }
  if (init.raw) {
    if (!res.ok) throw new ApiError(await safeMessage(res), res.status)
    return res as unknown as T
  }
  let body: Envelope<T> | null = null
  try { body = await res.json() } catch { /* non-JSON */ }
  if (!res.ok || !body || body.success === false) {
    if (res.status === 401 && token) {
      auth.clear()
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('rizq:signed-out'))
    }
    throw new ApiError(body?.message || `Request failed (${res.status})`, res.status)
  }
  return body.data
}

async function safeMessage(res: Response): Promise<string> {
  try { return (await res.json()).message || `Request failed (${res.status})` } catch { return `Request failed (${res.status})` }
}

const q = (params: Record<string, string | number | undefined>) => {
  const s = Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
  return s.length ? `?${s.join('&')}` : ''
}

export const api = {
  register: (b: { email: string; password: string; full_name: string }) => request<AuthResult>('/auth/register', { method: 'POST', json: b }),
  login: (b: { email: string; password: string }) => request<AuthResult>('/auth/login', { method: 'POST', json: b }),
  demo: () => request<AuthResult>('/auth/demo', { method: 'POST' }),
  logout: () => request<null>('/auth/logout', { method: 'POST' }),
  me: () => request<User>('/auth/me'),
  updateMe: (b: Partial<Omit<User, 'id' | 'email' | 'is_demo' | 'push_enabled' | 'hawl_start_date' | 'last_zakat_paid_amount'>>) =>
    request<User>('/auth/me', { method: 'PATCH', json: b }),
  deleteMe: () => request<null>('/auth/me', { method: 'DELETE' }),

  dashboard: () => request<Dashboard>('/dashboard'),
  monthDetail: (year: number, month: number) => request<MonthDetail>(`/summaries/${year}/${month}`),

  expenses: (p: { month?: number; year?: number; page_size?: number }) => request<Page<Txn>>('/expenses' + q(p)),
  incomes: (p: { month?: number; year?: number; page_size?: number }) => request<Page<Txn>>('/incomes' + q(p)),
  addExpense: (b: { amount: number; category: string; description?: string; date: string }) => request<Txn>('/expenses', { method: 'POST', json: b }),
  addIncome: (b: { amount: number; source: string; description?: string; date: string }) => request<Txn>('/incomes', { method: 'POST', json: b }),
  deleteExpense: (id: string) => request<null>(`/expenses/${id}`, { method: 'DELETE' }),
  deleteIncome: (id: string) => request<null>(`/incomes/${id}`, { method: 'DELETE' }),

  zakatStatus: () => request<ZakatStatus>('/zakat/status'),
  zakatRecords: () => request<ZakatRecord[]>('/zakat/records'),
  payZakat: (id: string, b: { paid_amount?: number; paid_date?: string } = {}) => request<ZakatRecord>(`/zakat/records/${id}/pay`, { method: 'POST', json: b }),

  vapidKey: () => request<{ public_key: string | null; enabled: boolean }>('/notifications/vapid-key'),
  subscribePush: (sub: PushSubscriptionJSON) => request<{ push_enabled: boolean }>('/notifications/subscribe', { method: 'POST', json: sub }),
  unsubscribePush: () => request<{ push_enabled: boolean }>('/notifications/subscribe', { method: 'DELETE' }),
  testPush: () => request<{ sent: boolean }>('/notifications/test', { method: 'POST' }),

  async downloadReport(year: number, month: number) {
    const res = await request<Response>(`/reports/${year}/${month}/pdf`, { raw: true })
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `rizq-report-${year}-${String(month).padStart(2, '0')}.pdf`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  },
}

/** Free hosting sleeps when idle. Pinging /health as soon as the login page opens starts the wake-up early. */
export function wakeServer() {
  try {
    const root = API_URL.replace(/\/api\/v1$/, '')
    fetch(root + '/health', { mode: 'no-cors', cache: 'no-store' }).catch(() => {})
  } catch { /* ignore */ }
}
