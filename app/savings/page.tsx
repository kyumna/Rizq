'use client'
import { AppFrame, ErrorBox, Screen, Skeleton, Title } from '@/components/AppFrame'
import { useDashboard, useMoney } from '@/lib/queries'
import { C, fmtDate, MONTHS, SERIF } from '@/lib/ui'

function Content() {
  const { data, isLoading, isError, error, refetch } = useDashboard()
  const { fmt, fmtShort } = useMoney()

  if (isLoading) return <Screen><Title>Savings</Title><Skeleton h={150} /><Skeleton h={190} /><Skeleton h={130} /></Screen>
  if (isError || !data) return <Screen><Title>Savings</Title><ErrorBox message={error instanceof Error ? error.message : 'Could not load savings.'} onRetry={() => refetch()} /></Screen>

  const { month, user, history } = data
  const saved = month.monthly_savings
  const rate = month.total_income > 0 ? Math.round((saved / month.total_income) * 100) : 0
  const bars = history.map(h => ({ m: MONTHS[h.month - 1], v: h.monthly_savings }))
  const tmax = Math.max(...bars.map(b => Math.abs(b.v)), 1)

  return (
    <Screen>
      <Title>Savings</Title>
      <div style={{ margin: '6px 20px 18px', background: C.sage, borderRadius: 26, padding: 24, color: '#EAF0E8' }}>
        <div style={{ fontSize: 13, opacity: .8 }}>Total savings · updated {fmtDate(data.today)}</div>
        <div style={{ fontFamily: SERIF, fontSize: 40, letterSpacing: '-.01em', margin: '4px 0 10px' }}>{fmt(data.cumulative_savings)}</div>
        <div style={{ display: 'flex', gap: 24 }}>
          <div><div style={{ fontSize: 12, opacity: .75 }}>This month</div><div style={{ fontSize: 16, fontWeight: 700, color: '#BBD0B6' }}>{saved >= 0 ? '+' : ''}{fmtShort(saved)}</div></div>
          <div><div style={{ fontSize: 12, opacity: .75 }}>Savings rate</div><div style={{ fontSize: 16, fontWeight: 700, color: '#BBD0B6' }}>{rate}%</div></div>
        </div>
      </div>

      <div style={{ margin: '0 20px 18px', background: '#fff', border: `1px solid ${C.border}`, borderRadius: 22, padding: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Saved each month</div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 130 }} role="img" aria-label="Monthly savings for the last six months">
          {bars.map((b, i) => {
            const h = Math.max(6, Math.round((Math.abs(b.v) / tmax) * 100))
            const last = i === bars.length - 1
            return (
              <div key={`${b.m}-${i}`} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                <div style={{ fontSize: 10, color: C.muted, marginBottom: 6 }}>{fmtShort(b.v)}</div>
                <div style={{ width: '100%', height: `${h}%`, background: b.v < 0 ? '#D9A89E' : last ? C.sage : '#C4D2C0', borderRadius: 7 }} />
                <div style={{ fontSize: 11, color: '#9A988C', marginTop: 7 }}>{b.m}</div>
              </div>
            )
          })}
        </div>
      </div>

      <div style={{ margin: '0 20px', background: '#FBF9F4', border: `1px solid ${C.border}`, borderRadius: 20, padding: '6px 18px' }}>
        {[
          { label: 'Starting balance', value: fmt(user.initial_savings), color: C.ink },
          { label: 'Income this month', value: '+' + fmt(month.total_income), color: C.sage },
          { label: 'Expenses this month', value: '−' + fmt(month.total_expenses), color: C.expense },
          ...(user.zakatable_assets > 0 ? [{ label: 'Other zakatable assets', value: fmt(user.zakatable_assets), color: C.ink }] : []),
        ].map((row, i, arr) => (
          <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 0', borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : 'none' }}>
            <span style={{ fontSize: 14, color: C.muted }}>{row.label}</span>
            <span style={{ fontSize: 14, fontWeight: 600, color: row.color }}>{row.value}</span>
          </div>
        ))}
      </div>
      <p style={{ fontSize: 12, color: '#9A988C', textAlign: 'center', padding: '16px 30px 0', lineHeight: 1.5 }}>
        Your total is your starting balance plus all income minus all expenses. It updates the moment you log an entry, and a monthly snapshot is saved automatically.
      </p>
    </Screen>
  )
}

export default function SavingsPage() {
  return <AppFrame><Content /></AppFrame>
}
