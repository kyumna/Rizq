'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api, auth, wakeServer } from '@/lib/api'
import { useSession } from '@/lib/session'
import { AuthFrame } from '@/components/AppFrame'
import { Field, FormError, PrimaryButton } from '@/components/Form'
import { C, SERIF } from '@/lib/ui'

export default function SignupPage() {
  const router = useRouter()
  const { start } = useSession()
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF(p => ({ ...p, [k]: e.target.value }))

  useEffect(() => {
    if (auth.get()) router.replace('/dashboard')
    else wakeServer()
  }, [router])

  const mismatch = f.confirm.length > 0 && f.password !== f.confirm
  const short = f.password.length > 0 && f.password.length < 8

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (f.password.length < 8) return setError('Password must be at least 8 characters.')
    if (f.password !== f.confirm) return setError('Passwords do not match.')
    setBusy(true)
    try {
      start(await api.register({ full_name: f.name.trim(), email: f.email.trim(), password: f.password }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setBusy(false)
    }
  }

  return (
    <AuthFrame>
      <div className="scrollbar-hide rz-screen rz-auth" style={{ height: '100%', overflow: 'auto', padding: '0 30px', display: 'flex', flexDirection: 'column' }}>
        <div className="rz-statusbar" />
        <form onSubmit={submit} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '24px 0' }}>
          <button type="button" onClick={() => router.push('/login')} style={{ fontSize: 14, color: C.muted, marginBottom: 22, cursor: 'pointer', background: 'none', border: 'none', textAlign: 'left', padding: 0 }}>
            ‹ Back to sign in
          </button>
          <h1 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 34, lineHeight: 1.05, letterSpacing: '-.01em', marginBottom: 8 }}>Create your<br />account</h1>
          <p style={{ fontSize: 15, color: C.muted, marginBottom: 26, lineHeight: 1.5 }}>Start tracking income, savings &amp; zakat, calmly.</p>

          <FormError message={error} />
          <Field label="Full name" autoComplete="name" value={f.name} onChange={set('name')} placeholder="Your name" required />
          <Field label="Email" type="email" autoComplete="email" value={f.email} onChange={set('email')} placeholder="you@email.com" required />
          <Field label="Password" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} placeholder="At least 8 characters" error={short ? 'Use at least 8 characters' : undefined} required />
          <Field label="Confirm password" type="password" autoComplete="new-password" value={f.confirm} onChange={set('confirm')} placeholder="••••••••" error={mismatch ? 'Passwords do not match' : undefined} required />

          <PrimaryButton type="submit" disabled={busy} style={{ marginTop: 4 }}>{busy ? 'Creating account…' : 'Create account'}</PrimaryButton>
        </form>
        <button onClick={() => router.push('/login')} style={{ textAlign: 'center', fontSize: 14, color: C.muted, paddingBottom: 24, cursor: 'pointer', background: 'none', border: 'none' }}>
          Already have an account? <span style={{ color: C.sage, fontWeight: 600 }}>Sign in</span>
        </button>
      </div>
    </AuthFrame>
  )
}
