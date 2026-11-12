'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useAppDispatch } from '@/store/hooks'
import { actions } from '@/store/uiSlice'
import { C } from '@/lib/ui'

const TABS = [
  { href: '/dashboard', label: 'Home' },
  { href: '/savings', label: 'Savings' },
  { href: '/reports', label: 'Reports' },
  { href: '/zakat', label: 'Zakat' },
]

export function BottomNav() {
  const dispatch = useAppDispatch()
  const router = useRouter()
  const path = usePathname() ?? ''
  const btn = (active: boolean) => ({ fontSize: 11, fontWeight: active ? 700 : 500, color: active ? C.sage : '#A7A597', textAlign: 'center' as const, background: 'none', border: 'none', cursor: 'pointer', padding: '10px 8px' })

  const tab = (i: number) => {
    const t = TABS[i]
    const active = path.startsWith(t.href)
    return (
      <button key={t.href} onClick={() => router.push(t.href)} style={btn(active)} aria-current={active ? 'page' : undefined}>
        {active ? '● ' : ''}{t.label}
      </button>
    )
  }

  return (
    <nav className="rz-bottomnav" aria-label="Main"
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 80, background: '#fff', borderTop: `1px solid ${C.border}`, alignItems: 'center', justifyContent: 'space-around', padding: '0 18px', zIndex: 5 }}>
      {tab(0)}
      {tab(1)}
      <button onClick={() => dispatch(actions.openSheet())} aria-label="Log entry"
        style={{ width: 52, height: 52, borderRadius: '50%', background: C.sage, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, marginTop: -22, boxShadow: '0 8px 18px -4px rgba(60,90,69,.6)', border: 'none', cursor: 'pointer', flexShrink: 0 }}>
        +
      </button>
      {tab(2)}
      {tab(3)}
    </nav>
  )
}
