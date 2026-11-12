'use client'
import { useRouter } from 'next/navigation'
import { C, fmtTime12, SERIF } from '@/lib/ui'

export function DailyReminder({ time, onDismiss }: { time: string; onDismiss: () => void }) {
  const router = useRouter()
  return (
    <div role="dialog" aria-label="End-of-day check-in" style={{ position: 'absolute', inset: 0, background: 'rgba(33,38,31,.45)', zIndex: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 30 }} className="animate-rzFade">
      <div style={{ background: C.paper, borderRadius: 26, padding: '26px 24px 22px', width: '100%', maxWidth: 440 }} className="animate-rzPop">
        <div style={{ width: 54, height: 54, borderRadius: 16, background: C.sageLight, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.sage, fontSize: 26, marginBottom: 18 }}>◔</div>
        <div style={{ fontFamily: SERIF, fontSize: 24, letterSpacing: '-.01em', marginBottom: 8 }}>End-of-day check-in</div>
        <div style={{ fontSize: 14, color: C.muted, lineHeight: 1.5, marginBottom: 22 }}>
          It&apos;s past {fmtTime12(time)} and nothing is logged for today yet. Keeping it daily makes your monthly savings accurate.
        </div>
        <button onClick={() => { onDismiss(); router.push('/entry') }}
          style={{ background: C.sage, color: '#fff', textAlign: 'center', padding: 16, borderRadius: 15, fontSize: 15, fontWeight: 600, marginBottom: 10, cursor: 'pointer', width: '100%', border: 'none' }}>
          Log now
        </button>
        <button onClick={onDismiss}
          style={{ textAlign: 'center', padding: 13, fontSize: 15, fontWeight: 600, color: C.muted, cursor: 'pointer', width: '100%', background: 'none', border: 'none' }}>
          Nothing to log today
        </button>
      </div>
    </div>
  )
}
