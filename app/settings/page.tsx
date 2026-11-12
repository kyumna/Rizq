'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { AppFrame, Screen, Title } from '@/components/AppFrame'
import { MoneyInput } from '@/components/Form'
import { useMe, useUpdateMe, useZakat } from '@/lib/queries'
import type { User } from '@/lib/types'
import { useSession } from '@/lib/session'
import { disablePush, enablePush, pushSupported } from '@/lib/push'
import { C, currencyLabel, fmtDate } from '@/lib/ui'
import { useAppDispatch } from '@/store/hooks'
import { actions } from '@/store/uiSlice'

const card: React.CSSProperties = { margin: '0 20px 16px', background: '#fff', border: `1px solid ${C.border}`, borderRadius: 20, padding: '6px 20px' }
const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '15px 0', borderBottom: `1px solid ${C.border}` }
const ctl: React.CSSProperties = { border: `1px solid ${C.border}`, borderRadius: 8, padding: '7px 10px', fontSize: 13, background: '#FAFAF6', outline: 'none' }

function Toggle({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={onChange}
      style={{ position: 'relative', width: 44, height: 26, cursor: 'pointer', background: 'none', border: 'none', flexShrink: 0 }}>
      <span style={{ display: 'block', width: 44, height: 26, borderRadius: 99, background: on ? C.sage : '#D9D6CE', transition: 'background .2s' }} />
      <span style={{ position: 'absolute', top: 3, left: on ? 21 : 3, width: 20, height: 20, borderRadius: 99, background: '#fff', transition: 'left .2s', boxShadow: '0 1px 3px rgba(0,0,0,.2)' }} />
    </button>
  )
}

function SettingsForm({ me }: { me: User }) {
  const router = useRouter()
  const dispatch = useAppDispatch()
  const { end } = useSession()
  const zakat = useZakat()
  const update = useUpdateMe()

  const [name, setName] = useState(me.full_name)
  const [savings, setSavings] = useState(String(Math.round(me.initial_savings)))
  const [income, setIncome] = useState(String(Math.round(me.monthly_income)))
  const [assets, setAssets] = useState(String(Math.round(me.zakatable_assets)))
  const [reminder, setReminder] = useState(me.reminder_enabled)
  const [time, setTime] = useState(me.reminder_time)
  const [standard, setStandard] = useState<'gold' | 'silver'>(me.nisab_standard)
  const [pushBusy, setPushBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const toast = (m: string) => dispatch(actions.setToast(m))

  const del = useMutation({
    mutationFn: api.deleteMe,
    onSuccess: async () => { await end() },
    onError: (e: Error) => toast(e.message),
  })

  const label = currencyLabel(me.currency)
  const num = (s: string) => (s ? parseInt(s, 10) : 0)

  async function save() {
    if (!name.trim()) return toast('Name cannot be empty')
    try {
      await update.mutateAsync({
        full_name: name.trim(), initial_savings: num(savings), monthly_income: num(income), zakatable_assets: num(assets),
        reminder_enabled: reminder, reminder_time: time, nisab_standard: standard,
      })
      toast('Settings saved')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save')
    }
  }

  async function togglePush() {
    setPushBusy(true)
    try {
      if (me.push_enabled) { await disablePush(); toast('Notifications turned off on this device') }
      else { await enablePush(); toast('Notifications enabled') }
      await update.mutateAsync({})
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not change notifications')
    } finally {
      setPushBusy(false)
    }
  }

  async function sendTest() {
    setPushBusy(true)
    try { await api.testPush(); toast('Test notification sent') }
    catch (e) { toast(e instanceof Error ? e.message : 'Could not send') }
    finally { setPushBusy(false) }
  }

  const supported = pushSupported()

  return (
    <Screen>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <button onClick={() => router.back()} aria-label="Back" style={{ background: 'none', border: 'none', padding: '18px 0 0 24px', cursor: 'pointer', color: '#3D4139', fontSize: 22, lineHeight: 1 }}>‹</button>
        <div style={{ flex: 1 }}><Title>Settings</Title></div>
      </div>

      <div style={{ ...card, padding: 20, marginTop: 12 }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Profile</div>
        <label htmlFor="s-name" style={{ fontSize: 13, color: C.muted, display: 'block', marginBottom: 4 }}>Full name</label>
        <input id="s-name" value={name} maxLength={100} onChange={e => setName(e.target.value)} style={{ width: '100%', border: `1px solid ${C.border}`, borderRadius: 12, padding: '12px 14px', fontSize: 15, background: '#FAFAF6', outline: 'none', marginBottom: 14 }} />
        <label htmlFor="s-email" style={{ fontSize: 13, color: C.muted, display: 'block', marginBottom: 4 }}>Email</label>
        <input id="s-email" value={me.is_demo ? 'Demo account' : me.email} readOnly style={{ width: '100%', border: `1px solid ${C.border}`, borderRadius: 12, padding: '12px 14px', fontSize: 15, background: '#F1EFE8', color: C.muted, outline: 'none' }} />
      </div>

      <div style={{ ...card, padding: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Your numbers</div>
        <MoneyInput label="Starting savings" value={savings} onChange={setSavings} currency={label} />
        <MoneyInput label="Typical monthly income" value={income} onChange={setIncome} currency={label} />
        <MoneyInput label="Gold / other zakatable assets" value={assets} onChange={setAssets} currency={label} />
      </div>

      <div style={card}>
        <div style={row}>
          <div><div style={{ fontSize: 14, fontWeight: 500 }}>Daily reminder</div><div style={{ fontSize: 12, color: C.muted }}>End-of-day expense check-in</div></div>
          <Toggle on={reminder} onChange={() => setReminder(r => !r)} label="Daily reminder" />
        </div>
        <div style={{ ...row, borderBottom: 'none' }}>
          <div><div style={{ fontSize: 14, fontWeight: 500 }}>Reminder time</div><div style={{ fontSize: 12, color: C.muted }}>In your local time ({me.timezone})</div></div>
          <input type="time" value={time} onChange={e => e.target.value && setTime(e.target.value)} aria-label="Reminder time" style={ctl} />
        </div>
      </div>

      <div style={card}>
        <div style={row}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 500 }}>Push notifications</div>
            <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.4 }}>
              {supported ? (me.push_enabled ? 'On for this device' : 'Daily reminder, monthly report and zakat alerts') : 'Not supported in this browser'}
            </div>
          </div>
          <button onClick={togglePush} disabled={!supported || pushBusy}
            style={{ ...ctl, fontWeight: 600, color: me.push_enabled ? C.expense : C.sage, cursor: 'pointer', flexShrink: 0 }}>
            {pushBusy ? '…' : me.push_enabled ? 'Turn off' : 'Turn on'}
          </button>
        </div>
        {me.push_enabled && (
          <div style={{ ...row, borderBottom: 'none' }}>
            <div style={{ fontSize: 14, fontWeight: 500 }}>Send a test notification</div>
            <button onClick={sendTest} disabled={pushBusy} style={{ ...ctl, fontWeight: 600, color: C.sage, cursor: 'pointer' }}>Send</button>
          </div>
        )}
      </div>

      <div style={card}>
        <div style={row}>
          <div><div style={{ fontSize: 14, fontWeight: 500 }}>Nisab standard</div><div style={{ fontSize: 12, color: C.muted }}>Gold or silver calculation</div></div>
          <select value={standard} onChange={e => setStandard(e.target.value as 'gold' | 'silver')} aria-label="Nisab standard" style={ctl}>
            <option value="gold">Gold</option>
            <option value="silver">Silver</option>
          </select>
        </div>
        <div style={row}>
          <div><div style={{ fontSize: 14, fontWeight: 500 }}>Zakat rate</div><div style={{ fontSize: 12, color: C.muted }}>Standard rate</div></div>
          <span style={{ fontSize: 14, fontWeight: 600, color: C.sage }}>2.5%</span>
        </div>
        <div style={{ ...row, borderBottom: 'none' }}>
          <div><div style={{ fontSize: 14, fontWeight: 500 }}>Last zakat paid</div><div style={{ fontSize: 12, color: C.muted }}>{zakat.data ? `Nisab now ${currencyLabel(me.currency)} ${Math.round(zakat.data.nisab_value).toLocaleString('en-US')}` : ''}</div></div>
          <span style={{ fontSize: 14, fontWeight: 600 }}>{fmtDate(me.last_zakat_paid_date)}</span>
        </div>
      </div>

      <div style={{ padding: '0 20px', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
        <button onClick={save} disabled={update.isPending}
          style={{ background: C.sage, color: '#fff', border: 'none', borderRadius: 16, padding: 16, fontSize: 16, fontWeight: 600, cursor: 'pointer' }}>
          {update.isPending ? 'Saving…' : 'Save changes'}
        </button>
        <button onClick={() => end()} style={{ background: '#fff', color: '#C0392B', border: '1px solid #EFCFCF', borderRadius: 16, padding: 16, fontSize: 16, fontWeight: 500, cursor: 'pointer' }}>
          Sign out
        </button>
        {!me.is_demo && (
          <button onClick={() => (confirmDelete ? del.mutate() : setConfirmDelete(true))} disabled={del.isPending}
            style={{ background: confirmDelete ? '#C0392B' : 'transparent', color: confirmDelete ? '#fff' : '#9A988C', border: 'none', borderRadius: 16, padding: 12, fontSize: 13, cursor: 'pointer' }}>
            {del.isPending ? 'Deleting…' : confirmDelete ? 'Tap again to permanently delete your account and all data' : 'Delete account'}
          </button>
        )}
      </div>
    </Screen>
  )
}

function Content() {
  const { data: me } = useMe()
  if (!me) return null
  return <SettingsForm me={me} />
}

export default function SettingsPage() {
  return <AppFrame><Content /></AppFrame>
}
