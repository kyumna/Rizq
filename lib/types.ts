export interface User {
  id: string
  email: string
  full_name: string
  currency: string
  initial_savings: number
  monthly_income: number
  zakatable_assets: number
  nisab_standard: 'gold' | 'silver'
  onboarding_complete: boolean
  hawl_start_date: string | null
  last_zakat_paid_date: string | null
  last_zakat_paid_amount: number
  timezone: string
  reminder_enabled: boolean
  reminder_time: string
  is_demo: boolean
  push_enabled: boolean
}

export interface AuthResult { access_token: string; token_type: string; user: User }

export interface MonthSummary {
  year: number
  month: number
  total_income: number
  total_expenses: number
  monthly_savings: number
  cumulative_savings: number
}

export interface CategoryTotal { category: string; amount: number }

export interface ZakatRecord {
  id: string
  hawl_start_date: string
  zakat_due_date: string
  savings_at_hawl: number
  nisab_value_at_hawl: number
  zakat_amount: number
  paid: boolean
  paid_date: string | null
  paid_amount: number | null
}

export interface ZakatStatus {
  nisab_standard: 'gold' | 'silver'
  nisab_value: number
  wealth: number
  above_nisab: boolean
  hawl_start_date: string | null
  hawl_due_date: string | null
  days_elapsed: number
  days_remaining: number | null
  hawl_days: number
  progress: number
  zakat_estimate: number
  due: boolean
  pending_record: ZakatRecord | null
  gold_price_per_gram: number
  silver_price_per_gram: number
  rates_source: string
}

export interface RecentTxn {
  id: string
  type: 'income' | 'expense'
  amount: number
  category: string
  description: string | null
  date: string
}

export interface Dashboard {
  today: string
  user: User
  month: MonthSummary
  cumulative_savings: number
  categories: CategoryTotal[]
  history: MonthSummary[]
  recent: RecentTxn[]
  logged_today: boolean
  has_income_this_month: boolean
  zakat: ZakatStatus
}

export interface Txn {
  id: string
  amount: number
  category?: string
  source?: string
  description: string | null
  date: string
  created_at: string
}

export interface Page<T> { items: T[]; total: number; page: number; page_size: number; total_amount: number }
export interface MonthDetail extends MonthSummary { categories: CategoryTotal[] }
