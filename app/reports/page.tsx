'use client'
import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { AppFrame, ErrorBox, Screen, Skeleton, Title } from '@/components/AppFrame'
import { useDashboard, useMonth, useMonthTxns, useMoney, type MonthTxn } from '@/lib/queries'
import { C, CAT_COLORS, fmtDay, MONTHS, SERIF } from '@/lib/ui'
import { useAppDispatch } from '@/store/hooks'
import { actions } from '@/store/uiSlice'

function TxnRow({ t, last, onDelete, busy }: { t: MonthTxn; last: boolean; onDelete: () => void; busy: boolean }) {
  const [confirm, setConfirm] = useState(false)
  useEffect(() => {
    if (!confirm) return
    const id = setTimeout(() => setConfirm(false), 3500)
    return () => clearTimeout(id)
  }, [confirm])
  const inc = t.type === 'income'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 0', borderBottom: last ? 'none' : `1px solid ${C.border}` }}>
      <div style={{ width: 34, height: 34, borderRadius: 10, background: inc ? C.sageLight : '#F3E4DF', color: inc ? C.sage : C.expense, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: 13, flexShrink: 0 }}>{t.label.charAt(0)}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 500 }}>{t.label}</div>
        <div style={{ fontSize: 12, color: C.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{fmtDay(t.date)}{t.description ? ` · ${t.description}` : ''}</div>
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, color: inc ? C.sage : C.expense }}>{inc ? '+' : '−'}{Math.round(t.amount).toLocaleString('en-US')}</div>
      <button onClick={() => (confirm ? onDelete() : setConfirm(true))} disabled={busy} aria-label={confirm ? 'Confirm delete' : 'Delete entry'}
        style={{ fontSize: 12, fontWeight: 600, color: confirm ? '#fff' : '#A7A597', background: confirm ? C.expense : 'transparent', border: 'none', borderRadius: 8, padding: '6px 8px', cursor: 'pointer' }}>
        {confirm ? 'Delete?' : '✕'}
      </button>
    </div>
  )
}

function Content() {
  const dispatch = useAppDispatch()
  const qc = useQueryClient()
  const dash = useDashboard()
  const { fmt } = useMoney()
  const [sel, setSel] = useState<{ y: number; m: number } | null>(null)

  const today = dash.data?.today
  const cur = today ? { y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) } : null
  const active = sel ?? cur
  const y = active?.y ?? 2026, m = active?.m ?? 1

  const detail = useMonth(y, m)
  const txns = useMonthTxns(y, m)

  const del = useMutation({
    mutationFn: (t: MonthTxn) => (t.type === 'expense' ? api.deleteExpense(t.id) : api.deleteIncome(t.id)),
    onSuccess: () => { qc.invalidateQueries(); dispatch(actions.setToast('Entry deleted')) },
    onError: (e: Error) => dispatch(actions.setToast(e.message)),
  })
  const pdf = useMutation({
    mutationFn: () => api.downloadReport(y, m),
    onError: (e: Error) => dispatch(actions.setToast(e.message)),
  })

  if (!cur || !active) {
    return <Screen><Title>Reports</Title>{dash.isError ? <ErrorBox message={dash.error instanceof Error ? dash.error.message : 'Could not load reports.'} onRetry={() => dash.refetch()} /> : <><Skeleton h={50} /><Skeleton h={160} /><Skeleton h={160} /></>}</Screen>
  }

  const isFuture = (yy: number, mm: number) => yy > cur.y || (yy === cur.y && mm > cur.m)
  const cats = detail.data?.categories ?? []
  const totalExp = cats.reduce((a, c) => a + c.amount, 0)
  const history = dash.data?.history ?? []
  const barMax = Math.max(...history.flatMap(h => [h.total_income, h.total_expenses]), 1)
  const d = detail.data

  return (
    <Screen>
      <Title right={
        <button onClick={() => pdf.mutate()} disabled={pdf.isPending}
          style={{ background: C.sage, color: '#fff', border: 'none', borderRadius: 10, padding: '9px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer', flexShrink: 0 }}>
          {pdf.isPending ? 'Preparing…' : 'Download PDF'}
        </button>
      }>Reports</Title>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, padding: '6px 20px 0' }}>
        <button onClick={() => setSel({ y: y - 1, m: Math.min(m, isFuture(y - 1, 12) ? cur.m : 12) })} aria-label="Previous year" style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: C.muted, padding: '0 8px' }}>‹</button>
        <span style={{ fontSize: 15, fontWeight: 600, minWidth: 48, textAlign: 'center' }}>{y}</span>
        <button onClick={() => y < cur.y && setSel({ y: y + 1, m: isFuture(y + 1, m) ? cur.m : m })} disabled={y >= cur.y} aria-label="Next year" style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: C.muted, padding: '0 8px' }}>›</button>
      </div>
      <div className="scrollbar-hide" style={{ display: 'flex', gap: 6, padding: '8px 20px 10px', overflowX: 'auto' }}>
        {MONTHS.map((name, i) => {
          const disabled = isFuture(y, i + 1)
          const on = m === i + 1
          return (
            <button key={name} disabled={disabled} onClick={() => setSel({ y, m: i + 1 })} aria-pressed={on}
              style={{ flexShrink: 0, padding: '7px 14px', borderRadius: 99, fontSize: 13, fontWeight: 500, cursor: 'pointer', border: on ? 'none' : `1px solid ${C.border}`, background: on ? C.sage : '#fff', color: on ? '#fff' : '#3D4139', opacity: disabled ? .4 : 1 }}>
              {name}
            </button>
          )
        })}
      </div>

      {detail.isError && <ErrorBox message={detail.error instanceof Error ? detail.error.message : 'Could not load this month.'} onRetry={() => detail.refetch()} />}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, margin: '8px 20px 12px' }}>
        {[
          { label: 'Income', value: d?.total_income, color: C.sage },
          { label: 'Expenses', value: d?.total_expenses, color: '#C0392B' },
          { label: 'Saved this month', value: d?.monthly_savings, color: '#2E6CA6' },
          { label: 'Total savings', value: d?.cumulative_savings, color: C.gold },
        ].map(c => (
          <div key={c.label} style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 16, padding: '14px 16px', minWidth: 0 }}>
            <div style={{ fontSize: 12, color: C.muted, marginBottom: 4 }}>{c.label}</div>
            {c.value === undefined ? <div className="rz-skeleton" style={{ height: 26, width: '70%' }} /> : <div style={{ fontSize: 20, fontFamily: SERIF, color: c.color, fontWeight: 500 }}>{fmt(c.value)}</div>}
          </div>
        ))}
      </div>

      <div style={{ margin: '0 20px 16px', background: '#fff', border: `1px solid ${C.border}`, borderRadius: 20, padding: '18px 20px' }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>Income vs expenses, last 6 months</div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', height: 104 }} role="img" aria-label="Income versus expenses for the last six months">
          {history.map(h => (
            <div key={`${h.year}-${h.month}`} style={{ flex: 1, display: 'flex', gap: 2, alignItems: 'flex-end', height: '100%' }}>
              <div style={{ flex: 1, background: C.sage, borderRadius: '3px 3px 0 0', height: `${(h.total_income / barMax) * 100}%`, minHeight: 3 }} />
              <div style={{ flex: 1, background: '#DCC0A0', borderRadius: '3px 3px 0 0', height: `${(h.total_expenses / barMax) * 100}%`, minHeight: 3 }} />
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
          {history.map(h => <div key={`${h.year}-${h.month}`} style={{ flex: 1, textAlign: 'center', fontSize: 10, color: '#9A988C' }}>{MONTHS[h.month - 1]}</div>)}
        </div>
        <div style={{ display: 'flex', gap: 14, marginTop: 10 }}>
          <div style={{ display: 'flex', gap: 5, alignItems: 'center', fontSize: 12, color: C.muted }}><span style={{ width: 10, height: 10, background: C.sage, borderRadius: 2 }} />Income</div>
          <div style={{ display: 'flex', gap: 5, alignItems: 'center', fontSize: 12, color: C.muted }}><span style={{ width: 10, height: 10, background: '#DCC0A0', borderRadius: 2 }} />Expenses</div>
        </div>
      </div>

      <div style={{ margin: '0 20px 16px', background: '#fff', border: `1px solid ${C.border}`, borderRadius: 20, padding: '18px 20px' }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>Expense breakdown</div>
        {detail.isLoading && <div className="rz-skeleton" style={{ height: 80 }} />}
        {!detail.isLoading && cats.length === 0 && <div style={{ fontSize: 14, color: C.muted }}>No expenses recorded for {MONTHS[m - 1]} {y}.</div>}
        {cats.map((c, i) => {
          const pct = totalExp > 0 ? (c.amount / totalExp) * 100 : 0
          return (
            <div key={c.category} style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 13 }}>{c.category} <span style={{ color: '#9A988C' }}>{Math.round(pct)}%</span></span>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{fmt(c.amount)}</span>
              </div>
              <div style={{ height: 6, background: '#F5F1E8', borderRadius: 99, overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: CAT_COLORS[i % CAT_COLORS.length], borderRadius: 99 }} />
              </div>
            </div>
          )
        })}
      </div>

      <div style={{ margin: '0 20px 16px', background: '#fff', border: `1px solid ${C.border}`, borderRadius: 20, padding: '18px 20px 8px' }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>All entries · {MONTHS[m - 1]} {y}</div>
        {txns.isLoading && <div className="rz-skeleton" style={{ height: 80 }} />}
        {txns.isError && <ErrorBox message="Could not load entries." onRetry={() => txns.refetch()} />}
        {txns.data && txns.data.length === 0 && <div style={{ fontSize: 14, color: C.muted, padding: '8px 0 14px' }}>Nothing logged this month.</div>}
        {txns.data?.map((t, i, arr) => (
          <TxnRow key={`${t.type}-${t.id}`} t={t} last={i === arr.length - 1} busy={del.isPending} onDelete={() => del.mutate(t)} />
        ))}
      </div>
    </Screen>
  )
}

export default function ReportsPage() {
  return <AppFrame><Content /></AppFrame>
}
