'use client'
import { useRouter } from 'next/navigation'
import { useAppDispatch } from '@/store/hooks'
import { actions } from '@/store/uiSlice'
import { C, SERIF } from '@/lib/ui'

export function ActionSheet() {
  const dispatch = useAppDispatch()
  const router = useRouter()
  const go = (type: 'expense' | 'income') => {
    dispatch(actions.startEntry(type))
    router.push('/entry')
  }
  const row = { display: 'flex', alignItems: 'center', gap: 14, background: '#fff', border: `1px solid ${C.border}`, borderRadius: 18, padding: 16, cursor: 'pointer', width: '100%', textAlign: 'left' as const }
  return (
    <>
      <div onClick={() => dispatch(actions.closeSheet())} style={{ position: 'absolute', inset: 0, background: 'rgba(33,38,31,.4)', zIndex: 20 }} className="animate-rzFade" />
      <div className="rz-sheet animate-rzUp" role="dialog" aria-label="Log an entry"
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, background: C.paper, borderRadius: '28px 28px 0 0', padding: '22px 22px 28px', zIndex: 21 }}>
        <div style={{ width: 40, height: 4, background: '#D9D2C2', borderRadius: 99, margin: '0 auto 18px' }} />
        <div style={{ fontFamily: SERIF, fontSize: 20, marginBottom: 16 }}>What would you like to log?</div>
        <button onClick={() => go('expense')} style={{ ...row, marginBottom: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 13, background: '#F3E4DF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.expense, fontSize: 22, fontWeight: 700, flexShrink: 0 }}>−</div>
          <div><div style={{ fontSize: 16, fontWeight: 600 }}>Log expense</div><div style={{ fontSize: 13, color: C.muted }}>Record money you spent</div></div>
        </button>
        <button onClick={() => go('income')} style={row}>
          <div style={{ width: 44, height: 44, borderRadius: 13, background: C.sageLight, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.sage, fontSize: 22, fontWeight: 700, flexShrink: 0 }}>+</div>
          <div><div style={{ fontSize: 16, fontWeight: 600 }}>Log income</div><div style={{ fontSize: 13, color: C.muted }}>Record money you received</div></div>
        </button>
      </div>
    </>
  )
}
