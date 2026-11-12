'use client'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { AppFrame, ErrorBox, Screen, Skeleton, Title } from '@/components/AppFrame'
import { useMoney, useZakat, useZakatRecords } from '@/lib/queries'
import { C, fmtDate, SERIF } from '@/lib/ui'
import { useAppDispatch } from '@/store/hooks'
import { actions } from '@/store/uiSlice'

function Content() {
  const dispatch = useAppDispatch()
  const qc = useQueryClient()
  const { data: z, isLoading, isError, error, refetch } = useZakat()
  const records = useZakatRecords()
  const { fmt } = useMoney()

  const pay = useMutation({
    mutationFn: (id: string) => api.payZakat(id),
    onSuccess: () => { qc.invalidateQueries(); dispatch(actions.setToast('Zakat marked as paid. Your next year has begun.')) },
    onError: (e: Error) => dispatch(actions.setToast(e.message)),
  })

  if (isLoading) return <Screen><Title>Zakat</Title><Skeleton h={170} /><Skeleton h={190} /></Screen>
  if (isError || !z) return <Screen><Title>Zakat</Title><ErrorBox message={error instanceof Error ? error.message : 'Could not load zakat.'} onRetry={() => refetch()} /></Screen>

  const pending = z.pending_record
  const amount = pending ? pending.zakat_amount : z.zakat_estimate
  const paid = (records.data ?? []).filter(r => r.paid)

  let headline: string
  if (z.due) headline = `Due since ${fmtDate(pending?.zakat_due_date)}`
  else if (z.hawl_due_date && z.days_remaining !== null) headline = `Due ${fmtDate(z.hawl_due_date)} · in ${z.days_remaining} days`
  else if (z.above_nisab) headline = 'Your zakat year starts today'
  else headline = 'Your wealth is below nisab, so no zakat is due'

  return (
    <Screen>
      <Title>Zakat</Title>

      <div style={{ margin: '6px 20px 16px', background: '#5A4A28', borderRadius: 26, padding: 24, color: '#F3ECDA' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 13, opacity: .85 }}>{z.due ? 'Zakat due now' : 'Estimated zakat'}</div>
          <div style={{ fontSize: 11, background: 'rgba(255,255,255,.16)', padding: '4px 10px', borderRadius: 99 }}>{z.above_nisab ? 'Above nisab' : 'Below nisab'}</div>
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 40, letterSpacing: '-.01em', margin: '6px 0 4px' }}>{fmt(amount)}</div>
        <div style={{ fontSize: 13, color: '#D8C79B' }}>{headline}</div>
        <div style={{ height: 7, background: 'rgba(255,255,255,.18)', borderRadius: 99, overflow: 'hidden', marginTop: 14 }} role="progressbar" aria-valuenow={Math.round(z.progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Zakat year progress">
          <div style={{ width: `${z.progress * 100}%`, height: '100%', background: '#D8B968', borderRadius: 99 }} />
        </div>
        {z.hawl_start_date && <div style={{ fontSize: 12, color: '#D8C79B', marginTop: 8 }}>Day {z.days_elapsed} of {z.hawl_days}</div>}
      </div>

      <div style={{ margin: '0 20px 16px', background: '#fff', border: `1px solid ${C.border}`, borderRadius: 20, padding: '6px 18px' }}>
        {[
          { label: 'Zakatable wealth', value: fmt(z.wealth) },
          { label: `Nisab (${z.nisab_standard})`, value: fmt(z.nisab_value) },
          { label: 'Rate', value: '2.5% of wealth' },
          { label: 'Zakat year began', value: fmtDate(z.hawl_start_date ?? pending?.hawl_start_date) },
        ].map((row, i, arr) => (
          <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '14px 0', borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : 'none' }}>
            <span style={{ fontSize: 14, color: C.muted }}>{row.label}</span>
            <span style={{ fontSize: 14, fontWeight: 600, textAlign: 'right' }}>{row.value}</span>
          </div>
        ))}
      </div>

      <p style={{ fontSize: 12, color: '#9A988C', padding: '0 24px 16px', lineHeight: 1.5 }}>
        Nisab is {z.nisab_standard === 'gold' ? '87.48 g of gold' : '612.36 g of silver'} at today&apos;s price ({z.rates_source === 'live' ? 'live market rate' : 'estimated rate, live prices unavailable'}). Zakat is 2.5% of wealth held above nisab for one lunar year (about 354 days). If your wealth falls below nisab, the year restarts. This is an estimate; please confirm with a qualified scholar.
      </p>

      {z.due && pending ? (
        <button onClick={() => pay.mutate(pending.id)} disabled={pay.isPending}
          style={{ margin: '0 20px 22px', background: C.gold, color: '#fff', textAlign: 'center', padding: 16, borderRadius: 16, fontSize: 16, fontWeight: 600, cursor: 'pointer', border: 'none', width: 'calc(100% - 40px)', display: 'block' }}>
          {pay.isPending ? 'Saving…' : `Mark ${fmt(pending.zakat_amount)} as paid`}
        </button>
      ) : (
        <div style={{ margin: '0 20px 22px', background: '#F1ECDD', borderRadius: 16, padding: '14px 16px', fontSize: 13.5, color: '#6B5E3A', lineHeight: 1.5 }}>
          {z.above_nisab ? 'Nothing to pay yet. You will get a notification when your zakat year completes.' : 'Nothing to pay. Keep logging and Rizq will start your zakat year automatically once you reach nisab.'}
        </div>
      )}

      <div style={{ padding: '0 24px' }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Payment history</div>
        {paid.length === 0 && <div style={{ fontSize: 14, color: C.muted, padding: '8px 0' }}>No payments recorded yet.</div>}
        {paid.map((r, i) => (
          <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: i < paid.length - 1 ? `1px solid ${C.border}` : 'none' }}>
            <div style={{ width: 38, height: 38, borderRadius: 11, background: '#F1ECDD', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.gold, fontWeight: 700, flexShrink: 0 }}>✓</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 500 }}>{fmtDate(r.paid_date)}</div>
              <div style={{ fontSize: 12, color: C.muted }}>Year of {fmtDate(r.hawl_start_date)}</div>
            </div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{fmt(r.paid_amount ?? r.zakat_amount)}</div>
          </div>
        ))}
      </div>
    </Screen>
  )
}

export default function ZakatPage() {
  return <AppFrame><Content /></AppFrame>
}
