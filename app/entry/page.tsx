'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { AppFrame } from '@/components/AppFrame'
import { useMoney } from '@/lib/queries'
import { C, EXPENSE_CATS, INCOME_CATS, SERIF, todayISO } from '@/lib/ui'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { actions } from '@/store/uiSlice'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫']

function Content() {
  const dispatch = useAppDispatch()
  const router = useRouter()
  const qc = useQueryClient()
  const draft = useAppSelector(s => s.ui.draft)
  const { label } = useMoney()

  // Deep link from the dashboard: /entry?type=income
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('type')
    if (t === 'income' || t === 'expense') dispatch(actions.startEntry(t))
  }, [dispatch])

  const save = useMutation({
    mutationFn: async () => {
      const amount = parseInt(draft.amount || '0', 10)
      const description = draft.note.trim() || undefined
      if (draft.type === 'expense') return api.addExpense({ amount, category: draft.category, description, date: draft.date })
      return api.addIncome({ amount, source: draft.category, description, date: draft.date })
    },
    onSuccess: () => {
      qc.invalidateQueries()
      dispatch(actions.setToast(draft.type === 'expense' ? 'Expense saved' : 'Income saved'))
      dispatch(actions.resetDraft())
      router.replace('/dashboard')
    },
    onError: (e: Error) => dispatch(actions.setToast(e.message)),
  })

  const isExpense = draft.type === 'expense'
  const entryColor = isExpense ? C.expense : C.sage
  const cats = isExpense ? EXPENSE_CATS : INCOME_CATS
  const displayAmt = draft.amount ? parseInt(draft.amount, 10).toLocaleString('en-US') : '0'

  function handleSave() {
    if (!parseInt(draft.amount || '0', 10)) { dispatch(actions.setToast('Enter an amount first')); return }
    save.mutate()
  }

  return (
    <div className="rz-screen rz-entry" style={{ height: '100%', display: 'flex', flexDirection: 'column', background: C.paper }}>
      <div className="rz-statusbar" />
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px 4px' }}>
        <button onClick={() => router.back()} aria-label="Back"
          style={{ width: 38, height: 38, borderRadius: '50%', background: '#fff', border: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, cursor: 'pointer', flexShrink: 0 }}>‹</button>
        <h1 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 22 }}>{isExpense ? 'Log expense' : 'Log income'}</h1>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          {(['expense', 'income'] as const).map(t => (
            <button key={t} onClick={() => dispatch(actions.startEntry(t))} aria-pressed={draft.type === t}
              style={{ padding: '7px 12px', borderRadius: 99, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize', border: `1px solid ${draft.type === t ? C.sage : C.line}`, background: draft.type === t ? C.sage : '#fff', color: draft.type === t ? '#fff' : C.muted }}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '6px 24px 0', minHeight: 90 }}>
        <div style={{ fontSize: 13, color: C.muted }}>Amount</div>
        <div style={{ fontFamily: SERIF, fontSize: 52, letterSpacing: '-.02em', color: entryColor, margin: '2px 0 4px', maxWidth: '100%', overflow: 'hidden' }} aria-live="polite">
          {label} {displayAmt}
        </div>
      </div>

      <div style={{ padding: '0 20px 6px' }}>
        <div style={{ fontSize: 12, color: C.muted, marginBottom: 8 }}>{isExpense ? 'Category' : 'Source'}</div>
        <div className="scrollbar-hide" style={{ display: 'flex', gap: 9, overflowX: 'auto', paddingBottom: 4 }}>
          {cats.map(name => {
            const selected = name === draft.category
            return (
              <button key={name} onClick={() => dispatch(actions.updateDraft({ category: name }))} aria-pressed={selected}
                style={{ padding: '10px 16px', borderRadius: 99, fontSize: 14, fontWeight: 500, whiteSpace: 'nowrap', cursor: 'pointer', background: selected ? C.sage : '#fff', color: selected ? '#fff' : C.muted, border: `1px solid ${selected ? C.sage : C.line}` }}>
                {name}
              </button>
            )
          })}
        </div>
      </div>

      <div style={{ padding: '10px 20px 4px', display: 'flex', gap: 10 }}>
        <input value={draft.note} maxLength={200} onChange={e => dispatch(actions.updateDraft({ note: e.target.value }))} placeholder="Add a note (optional)" aria-label="Note"
          style={{ flex: 1, minWidth: 0, background: '#fff', border: `1px solid ${C.line}`, borderRadius: 14, padding: '13px 16px', fontSize: 14, outline: 'none' }} />
        <input type="date" value={draft.date} max={todayISO()} onChange={e => e.target.value && dispatch(actions.updateDraft({ date: e.target.value }))} aria-label="Date"
          style={{ width: 138, background: '#fff', border: `1px solid ${C.line}`, borderRadius: 14, padding: '12px 10px', fontSize: 13, outline: 'none', color: C.ink }} />
      </div>

      <div style={{ background: '#fff', borderTop: `1px solid ${C.border}`, padding: '14px 18px 18px', borderRadius: '24px 24px 0 0', marginTop: 8 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 9, marginBottom: 12 }}>
          {KEYS.map(k => (
            <button key={k} onClick={() => dispatch(k === '⌫' ? actions.backspaceAmount() : actions.appendAmount(k))} aria-label={k === '⌫' ? 'Delete' : k}
              style={{ textAlign: 'center', padding: '15px 0', fontSize: 21, fontWeight: 600, color: C.ink, background: C.paper, borderRadius: 14, cursor: 'pointer', border: 'none' }}>
              {k}
            </button>
          ))}
        </div>
        <button onClick={handleSave} disabled={save.isPending}
          style={{ background: entryColor, color: '#fff', textAlign: 'center', padding: 16, borderRadius: 16, fontSize: 16, fontWeight: 600, cursor: 'pointer', border: 'none', width: '100%' }}>
          {save.isPending ? 'Saving…' : `Save ${isExpense ? 'expense' : 'income'}`}
        </button>
      </div>
    </div>
  )
}

export default function EntryPage() {
  return <AppFrame nav={false}><Content /></AppFrame>
}
