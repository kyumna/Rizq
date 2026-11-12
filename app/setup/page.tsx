'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { auth } from '@/lib/api'
import { useMe, useUpdateMe } from '@/lib/queries'
import { AuthFrame } from '@/components/AppFrame'
import { FormError, MoneyInput, PrimaryButton } from '@/components/Form'
import { Splash } from '@/components/Splash'
import { browserTimezone, C, SERIF, todayISO } from '@/lib/ui'

const toNum = (s: string) => (s ? parseInt(s, 10) : 0)

export default function SetupPage() {
  const router = useRouter()
  const me = useMe()
  const update = useUpdateMe()
  const [savings, setSavings] = useState('')
  const [income, setIncome] = useState('')
  const [assets, setAssets] = useState('')
  const [lastPaid, setLastPaid] = useState('')
  const [standard, setStandard] = useState<'gold' | 'silver'>('gold')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!auth.get()) router.replace('/login')
  }, [router])
  useEffect(() => {
    if (me.data?.onboarding_complete) router.replace('/dashboard')
  }, [me.data, router])

  if (!me.data) return <Splash />

  async function finish(skip: boolean) {
    setError(null)
    try {
      await update.mutateAsync({
        onboarding_complete: true,
        timezone: browserTimezone() ?? undefined,
        ...(skip ? {} : {
          initial_savings: toNum(savings),
          monthly_income: toNum(income),
          zakatable_assets: toNum(assets),
          nisab_standard: standard,
          ...(lastPaid ? { last_zakat_paid_date: lastPaid } : {}),
        }),
      })
      router.replace('/dashboard')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save. Please try again.')
    }
  }

  const label = me.data.currency === 'PKR' ? 'Rs' : me.data.currency
  return (
    <AuthFrame>
      <div className="scrollbar-hide rz-screen rz-auth" style={{ height: '100%', overflow: 'auto', padding: '0 26px 30px' }}>
        <div className="rz-statusbar" />
        <div style={{ paddingTop: 26 }}>
          <div style={{ fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase', color: C.gold, fontWeight: 600, marginBottom: 8 }}>One-time setup</div>
          <h1 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 30, lineHeight: 1.15, letterSpacing: '-.01em', marginBottom: 8 }}>Let&apos;s start from<br />where you are.</h1>
          <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.5, marginBottom: 26 }}>
            We&apos;ll add each month&apos;s savings on top of this and use it to work out your zakat automatically.
          </p>

          <FormError message={error} />
          <MoneyInput label="Current total savings" value={savings} onChange={setSavings} currency={label} />
          <MoneyInput label="Typical monthly income" value={income} onChange={setIncome} currency={label} />

          <div style={{ background: '#F1ECDD', border: '1px solid #E7DEC6', borderRadius: 18, padding: 18, marginBottom: 18 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#8A7B52', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 14 }}>Zakat details</div>

            <label htmlFor="lastpaid" style={{ fontSize: 13, fontWeight: 600 }}>Last zakat paid on <span style={{ color: '#9A988C', fontWeight: 400 }}>(optional)</span></label>
            <input id="lastpaid" type="date" max={todayISO()} value={lastPaid} onChange={e => setLastPaid(e.target.value)}
              style={{ width: '100%', background: '#fff', border: '1px solid #E7DEC6', borderRadius: 12, padding: '13px 14px', margin: '8px 0 16px', fontSize: 15, outline: 'none', color: C.ink, display: 'block' }} />

            <MoneyInput label="Gold / other zakatable assets" value={assets} onChange={setAssets} currency={label} optional tint="#E7DEC6" />

            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Nisab based on</div>
            <div style={{ display: 'flex', gap: 8 }}>
              {(['gold', 'silver'] as const).map(s => (
                <button key={s} type="button" onClick={() => setStandard(s)} aria-pressed={standard === s}
                  style={{ flex: 1, padding: '12px 0', borderRadius: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize', background: standard === s ? C.sage : '#fff', color: standard === s ? '#fff' : C.muted, border: `1px solid ${standard === s ? C.sage : '#E7DEC6'}` }}>
                  {s}
                </button>
              ))}
            </div>
            <p style={{ fontSize: 12, color: '#8A7B52', marginTop: 10, lineHeight: 1.45 }}>
              Silver gives a lower threshold, so more people owe zakat. Gold is the more common modern choice. Ask your scholar if unsure.
            </p>
          </div>

          <PrimaryButton onClick={() => finish(false)} disabled={update.isPending}>{update.isPending ? 'Saving…' : 'Finish setup'}</PrimaryButton>
          <button onClick={() => finish(true)} disabled={update.isPending} style={{ textAlign: 'center', fontSize: 14, color: C.muted, paddingTop: 16, cursor: 'pointer', background: 'none', border: 'none', width: '100%' }}>
            Skip for now
          </button>
        </div>
      </div>
    </AuthFrame>
  )
}
