'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api, auth, wakeServer } from '@/lib/api'
import { useSession } from '@/lib/session'
import { AuthFrame } from '@/components/AppFrame'
import { Field, FormError, PrimaryButton, SecondaryButton } from '@/components/Form'
import { Logo } from '@/components/Splash'
import { C, SERIF } from '@/lib/ui'

export default function LoginPage() {
  const router = useRouter()
  const { start } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState<null | 'login' | 'demo'>(null)
  const [slow, setSlow] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (auth.get()) { router.replace('/dashboard'); return }
    wakeServer()
  }, [router])

  async function run(kind: 'login' | 'demo') {
    setError(null)
    setBusy(kind)
    setSlow(false)
    const timer = setTimeout(() => setSlow(true), 4000)
    try {
      const res = kind === 'demo' ? await api.demo() : await api.login({ email: email.trim(), password })
      start(res)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
      setBusy(null)
    } finally {
      clearTimeout(timer)
    }
  }

  return (
    <AuthFrame>
      <div className="scrollbar-hide rz-screen rz-auth" style={{ height: '100%', overflow: 'auto', padding: '0 30px', display: 'flex', flexDirection: 'column' }}>
        <div className="rz-statusbar" />
        <form onSubmit={e => { e.preventDefault(); if (!busy) run('login') }} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '24px 0' }}>
          <div style={{ marginBottom: 26 }}><Logo size={60} /></div>
          <h1 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 42, lineHeight: 1, letterSpacing: '-.01em', marginBottom: 10 }}>Rizq</h1>
          <p style={{ fontSize: 15, color: C.muted, marginBottom: 30, lineHeight: 1.5 }}>
            Mindful money, every month.<br />Savings &amp; zakat in one calm place.
          </p>

          <FormError message={error} />
          <Field label="Email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@email.com" required />
          <div style={{ position: 'relative' }}>
            <Field label="Password" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required style={{ paddingRight: 56 }} />
            <button type="button" onClick={() => setShow(s => !s)} style={{ position: 'absolute', right: 16, top: 34, color: C.sage, fontSize: 13, fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer' }}>
              {show ? 'Hide' : 'Show'}
            </button>
          </div>

          <PrimaryButton type="submit" disabled={!!busy} style={{ marginTop: 6 }}>{busy === 'login' ? 'Signing in…' : 'Sign in'}</PrimaryButton>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '20px 0', color: '#A7A597', fontSize: 12 }}>
            <div style={{ flex: 1, height: 1, background: C.line }} />or<div style={{ flex: 1, height: 1, background: C.line }} />
          </div>

          <SecondaryButton type="button" disabled={!!busy} onClick={() => run('demo')}>
            {busy === 'demo' ? 'Setting up your demo…' : 'Try the demo, no sign up'}
          </SecondaryButton>
          {slow && <p style={{ fontSize: 12.5, color: C.muted, textAlign: 'center', marginTop: 12, lineHeight: 1.5 }}>The server was asleep and is waking up. This can take up to a minute the first time.</p>}
        </form>

        <button onClick={() => router.push('/signup')} style={{ textAlign: 'center', fontSize: 14, color: C.muted, paddingBottom: 24, cursor: 'pointer', background: 'none', border: 'none' }}>
          New here? <span style={{ color: C.sage, fontWeight: 600 }}>Create account</span>
        </button>
      </div>
    </AuthFrame>
  )
}
