'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AppFrame, ErrorBox, Screen, Skeleton } from '@/components/AppFrame'
import { DailyReminder } from '@/components/DailyReminder'
import { useDashboard, useMoney } from '@/lib/queries'
import { C, fmtDay, fmtTime12, SERIF } from '@/lib/ui'
import type { Dashboard } from '@/lib/types'

function Sparkline({ points }: { points: number[] }) {
  if (points.length < 2) return <div style={{ height: 46 }} />
  const min = Math.min(...points), max = Math.max(...points)
  const span = max - min || 1
  const coords = points.map((p, i) => `${(i / (points.length - 1)) * 280},${40 - ((p - min) / span) * 34}`).join(' ')
  return (
    <svg width="100%" height="46" viewBox="0 0 280 46" preserveAspectRatio="none" style={{ marginTop: 14 }} aria-hidden="true">
      <polyline points={coords} fill="none" stroke="#BBD0B6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

function ZakatCard({ z, onClick, fmt }: { z: Dashboard['zakat']; onClick: () => void; fmt: (n: number) => string }) {
  let title = 'Below nisab, no zakat due'
  let sub: string | null = null
  if (z.due) { title = 'Zakat is due now'; sub = 'Tap to pay and start your next year' }
  else if (z.above_nisab && z.days_remaining !== null) title = `Zakat due in ${z.days_remaining} day${z.days_remaining === 1 ? '' : 's'}`
  else if (z.above_nisab) title = 'Your zakat year is starting'
  return (
    <div role="button" tabIndex={0} onClick={onClick} onKeyDown={e => e.key === 'Enter' && onClick()}
      style={{ margin: '8px 20px 14px', background: '#F1ECDD', border: '1px solid #E7DEC6', borderRadius: 20, padding: 18, cursor: 'pointer' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>{title}</div>
        <div style={{ fontSize: 12, color: '#8A7B52' }}>2.5%</div>
      </div>
      <div style={{ fontFamily: SERIF, fontSize: 24, margin: '6px 0 10px' }}>{fmt(z.zakat_estimate)}</div>
      <div style={{ height: 7, background: '#E3D7B8', borderRadius: 99, overflow: 'hidden' }}>
        <div style={{ width: `${Math.max(z.progress * 100, z.above_nisab ? 3 : 0)}%`, height: '100%', background: C.gold, borderRadius: 99 }} />
      </div>
      {sub && <div style={{ fontSize: 12, color: '#8A7B52', marginTop: 8 }}>{sub}</div>}
    </div>
  )
}

function Content() {
  const router = useRouter()
  const { data, isLoading, isError, error, refetch } = useDashboard()
  const { fmt, fmtShort } = useMoney()
  const [showReminder, setShowReminder] = useState(false)

  // In-app nudge: after the user's reminder time, if nothing is logged today (once per day).
  useEffect(() => {
    if (!data?.user.reminder_enabled || data.logged_today) return
    const now = new Date()
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    if (hhmm < data.user.reminder_time) return
    try { if (localStorage.getItem('rizq_reminder_seen') === data.today) return } catch { /* ignore */ }
    const t = setTimeout(() => setShowReminder(true), 1200)
    return () => clearTimeout(t)
  }, [data])

  const dismiss = () => {
    setShowReminder(false)
    try { if (data) localStorage.setItem('rizq_reminder_seen', data.today) } catch { /* ignore */ }
  }

  if (isLoading) return (
    <Screen className="rz-home"><div style={{ height: 70 }} /><Skeleton h={170} /><Skeleton h={70} /><Skeleton h={110} /></Screen>
  )
  if (isError || !data) return <Screen className="rz-home"><ErrorBox message={error instanceof Error ? error.message : 'Could not load your dashboard.'} onRetry={() => refetch()} /></Screen>

  const { month, user, zakat: z } = data
  const firstName = user.full_name.split(' ')[0]
  const trend = data.history.map(h => h.cumulative_savings)
  const saved = month.monthly_savings

  return (
    <>
      <Screen className="rz-home">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 24px 8px' }}>
          <div>
            <div style={{ fontSize: 13, color: C.muted }}>Assalamu alaikum,</div>
            <h1 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 26, letterSpacing: '-.01em' }}>{firstName}</h1>
          </div>
          <button className="rz-hide-desktop" onClick={() => router.push('/settings')} aria-label="Settings"
            style={{ width: 42, height: 42, borderRadius: '50%', background: C.sageLight, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.sage, fontWeight: 700, fontSize: 16, border: 'none', cursor: 'pointer', flexShrink: 0 }}>
            {firstName.charAt(0).toUpperCase()}
          </button>
        </div>

        {user.is_demo && (
          <div style={{ margin: '4px 20px 6px', background: '#F1ECDD', border: '1px solid #E7DEC6', borderRadius: 14, padding: '10px 14px', fontSize: 12.5, color: '#6B5E3A', lineHeight: 1.45 }}>
            You are exploring a demo account with sample data. It is deleted automatically after 24 hours.
          </div>
        )}

        <div className="rz-home-grid">
          <div>
            <div style={{ margin: '8px 20px 16px', background: C.sage, borderRadius: 26, padding: '24px 24px 20px', color: '#EAF0E8' }}>
              <div style={{ fontSize: 13, opacity: .8 }}>Total savings</div>
              <div style={{ fontFamily: SERIF, fontSize: 38, letterSpacing: '-.01em', margin: '4px 0 2px' }}>{fmt(data.cumulative_savings)}</div>
              <div style={{ fontSize: 13, color: '#BBD0B6' }}>{saved >= 0 ? '▲' : '▼'} {fmt(Math.abs(saved))} {saved >= 0 ? 'saved' : 'overspent'} this month</div>
              <Sparkline points={trend} />
            </div>

            <div style={{ display: 'flex', gap: 12, padding: '0 20px', marginBottom: 18 }}>
              {[
                { label: 'Income', value: fmtShort(month.total_income), color: C.ink },
                { label: 'Expenses', value: fmtShort(month.total_expenses), color: C.expense },
                { label: 'Saved', value: fmtShort(saved), color: saved >= 0 ? C.sage : C.expense },
              ].map(c => (
                <div key={c.label} style={{ flex: 1, background: '#fff', border: `1px solid ${C.border}`, borderRadius: 18, padding: 14, minWidth: 0 }}>
                  <div style={{ fontSize: 12, color: C.muted }}>{c.label}</div>
                  <div style={{ fontSize: 17, fontWeight: 700, marginTop: 3, color: c.color }}>{c.value}</div>
                </div>
              ))}
            </div>

            {!data.has_income_this_month && (
              <button onClick={() => router.push('/entry?type=income')} style={{ margin: '0 20px 18px', width: 'calc(100% - 40px)', textAlign: 'left', background: C.sageLight, border: 'none', borderRadius: 16, padding: '13px 16px', fontSize: 13.5, color: C.sage, cursor: 'pointer', lineHeight: 1.4 }}>
                No income logged for this month yet. <b>Add it</b> so your savings stay accurate.
              </button>
            )}
          </div>

          <div>
            <ZakatCard z={z} fmt={fmt} onClick={() => router.push('/zakat')} />

            <div style={{ margin: '0 20px 18px', display: 'flex', alignItems: 'center', gap: 12, background: '#fff', border: '1px dashed #D9D2C2', borderRadius: 16, padding: '13px 16px' }}>
              <div style={{ width: 30, height: 30, borderRadius: 9, background: C.sageLight, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.sage, fontSize: 15, flexShrink: 0 }}>◔</div>
              <div style={{ flex: 1, fontSize: 13, color: C.muted, lineHeight: 1.35 }}>
                {user.reminder_enabled ? <>Daily reminder on · <span style={{ color: C.ink, fontWeight: 600 }}>{fmtTime12(user.reminder_time)}</span></> : 'Daily reminder is off'}
              </div>
              <button onClick={() => router.push('/settings')} style={{ fontSize: 12, color: C.sage, fontWeight: 600, cursor: 'pointer', background: 'none', border: 'none' }}>Edit</button>
            </div>

            <div style={{ padding: '0 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 6 }}>
                <span style={{ fontWeight: 600 }}>Recent</span>
                <button onClick={() => router.push('/reports')} style={{ color: C.sage, cursor: 'pointer', background: 'none', border: 'none', fontSize: 14 }}>See all</button>
              </div>
              {data.recent.length === 0 && (
                <div style={{ fontSize: 14, color: C.muted, padding: '18px 0', lineHeight: 1.5 }}>Nothing logged yet. Tap <b>+</b> to record your first expense or income.</div>
              )}
              {data.recent.slice(0, 5).map((t, i, arr) => {
                const inc = t.type === 'income'
                return (
                  <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : 'none' }}>
                    <div style={{ width: 38, height: 38, borderRadius: 11, background: inc ? C.sageLight : '#F3E4DF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: inc ? C.sage : C.expense, fontWeight: 600, fontSize: 14, flexShrink: 0 }}>
                      {t.category.charAt(0)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 500 }}>{t.category}</div>
                      <div style={{ fontSize: 12, color: C.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{fmtDay(t.date)}{t.description ? ` · ${t.description}` : ''}</div>
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: inc ? C.sage : C.expense }}>{inc ? '+' : '−'}{Math.round(t.amount).toLocaleString('en-US')}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </Screen>
      {showReminder && <DailyReminder time={user.reminder_time} onDismiss={dismiss} />}
    </>
  )
}

export default function DashboardPage() {
  return <AppFrame><Content /></AppFrame>
}
