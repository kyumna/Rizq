export const SERIF = "'Newsreader Variable', 'Newsreader', Georgia, serif"

export const C = {
  sage: '#3C5A45',
  sageLight: '#E8EEE7',
  paper: '#F4F1EA',
  ink: '#21261F',
  muted: '#6B7065',
  border: '#ECE7DC',
  line: '#E7E2D7',
  expense: '#A8584A',
  gold: '#A98A45',
}

export const CAT_COLORS = ['#3C5A45', '#5C7A65', '#7C9483', '#9DAE9C', '#B6C0B1', '#C9B98E', '#A98A45']
export const EXPENSE_CATS = ['Food', 'Transport', 'Rent', 'Bills', 'Shopping', 'Health', 'Education', 'Charity', 'Other']
export const INCOME_CATS = ['Salary', 'Freelance', 'Business', 'Investment', 'Gift', 'Other']

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function currencyLabel(currency: string): string {
  return currency === 'PKR' ? 'Rs' : currency
}

export function makeMoney(currency = 'PKR') {
  const label = currencyLabel(currency)
  const fmt = (n: number) => `${n < 0 ? '−' : ''}${label} ${Math.abs(Math.round(n)).toLocaleString('en-US')}`
  const fmtShort = (n: number) => {
    const v = Math.round(n)
    const a = Math.abs(v)
    const sign = v < 0 ? '−' : ''
    if (a >= 1_000_000) return sign + (a / 1_000_000).toFixed(a % 1_000_000 === 0 ? 0 : 1) + 'M'
    if (a >= 100_000) return sign + (a / 1000).toFixed(0) + 'k'
    if (a >= 1000) return sign + (a / 1000).toFixed(a % 1000 === 0 ? 0 : 1) + 'k'
    return sign + a
  }
  return { fmt, fmtShort, label }
}

/** Local calendar date as YYYY-MM-DD (toISOString would shift it to UTC). */
export function todayISO(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return 'Not yet'
  const d = new Date(iso + 'T00:00:00')
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

export function fmtDay(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}

export function browserTimezone(): string | null {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null } catch { return null }
}

export function fmtTime12(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`
}
