'use client'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { auth } from '@/lib/api'
import { useMe, useUpdateMe } from '@/lib/queries'
import { browserTimezone, C } from '@/lib/ui'
import { useAppSelector } from '@/store/hooks'
import { Splash } from './Splash'
import { Sidebar } from './Sidebar'
import { BottomNav } from './BottomNav'
import { ActionSheet } from './ActionSheet'
import { Toast } from './Toast'

function subscribeAuth(cb: () => void) {
  window.addEventListener('rizq:signed-out', cb)
  window.addEventListener('storage', cb)
  return () => { window.removeEventListener('rizq:signed-out', cb); window.removeEventListener('storage', cb) }
}
const hasToken = () => !!auth.get()

/** Skeleton while data loads, so screens never flash empty numbers. */
export function Skeleton({ h = 90, mx = 20, mb = 16 }: { h?: number; mx?: number; mb?: number }) {
  return <div className="rz-skeleton" style={{ height: h, margin: `0 ${mx}px ${mb}px` }} />
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" style={{ margin: '16px 20px', background: '#F8EBE7', border: '1px solid #EBCFC8', color: '#7C3A2E', borderRadius: 16, padding: '14px 16px', fontSize: 14, lineHeight: 1.5 }}>
      {message}
      {onRetry && (
        <button onClick={onRetry} style={{ display: 'block', marginTop: 8, background: 'none', border: 'none', color: C.sage, fontWeight: 600, cursor: 'pointer', padding: 0, fontSize: 14 }}>
          Try again
        </button>
      )}
    </div>
  )
}

/** Scrolling content area used by every signed-in screen. */
export function Screen({ children, className = '', pad = 104 }: { children: React.ReactNode; className?: string; pad?: number }) {
  return (
    <div className={`rz-screen scrollbar-hide ${className}`} style={{ height: '100%', overflow: 'auto', paddingBottom: pad }}>
      <div className="rz-statusbar" />
      {children}
    </div>
  )
}

export function Title({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div style={{ padding: '18px 24px 6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
      <h1 style={{ fontFamily: "'Newsreader Variable', Georgia, serif", fontWeight: 400, fontSize: 28, letterSpacing: '-.01em' }}>{children}</h1>
      {right}
    </div>
  )
}

/**
 * Shell for signed-in screens: guards the route, loads the profile, applies the
 * onboarding redirect and renders navigation + overlays.
 */
export function AppFrame({ children, nav = true }: { children: React.ReactNode; nav?: boolean }) {
  const router = useRouter()
  const ready = useSyncExternalStore(subscribeAuth, hasToken, () => false)
  const me = useMe()
  const update = useUpdateMe()
  const tzSynced = useRef(false)
  const showSheet = useAppSelector(s => s.ui.showSheet)

  useEffect(() => {
    if (!auth.get()) { router.replace('/login'); return }
    const out = () => router.replace('/login')
    window.addEventListener('rizq:signed-out', out)
    return () => window.removeEventListener('rizq:signed-out', out)
  }, [router])

  useEffect(() => {
    if (me.data && !me.data.onboarding_complete) router.replace('/setup')
  }, [me.data, router])

  // Keep the profile timezone in step with the browser so "today" and reminders line up.
  useEffect(() => {
    const tz = browserTimezone()
    if (me.data && tz && !me.data.is_demo && me.data.timezone !== tz && me.data.onboarding_complete && !tzSynced.current) {
      tzSynced.current = true
      update.mutate({ timezone: tz })
    }
  }, [me.data, update])

  if (!ready || me.isLoading) return <Splash />
  if (me.isError && (me.error as { status?: number })?.status !== 401) {
    return (
      <div className="rz-stage">
        <div style={{ maxWidth: 360, padding: 24 }}>
          <ErrorBox message={me.error instanceof Error ? me.error.message : 'Something went wrong.'} onRetry={() => me.refetch()} />
          <button onClick={() => { auth.clear(); router.replace('/login') }} style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', fontSize: 14, margin: '0 20px' }}>Back to sign in</button>
        </div>
      </div>
    )
  }
  if (!me.data) return <Splash />

  return (
    <div className="rz-stage">
      <div className="rz-frame">
        <Sidebar />
        <div className="rz-main">
          {children}
          {nav && <BottomNav />}
          {showSheet && <ActionSheet />}
          <Toast />
        </div>
      </div>
    </div>
  )
}

/** Shell for sign in / sign up / setup (no navigation). */
export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="rz-stage">
      <div className="rz-frame">
        <div className="rz-main">
          {children}
          <Toast />
        </div>
      </div>
    </div>
  )
}

