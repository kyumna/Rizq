'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useAppDispatch } from '@/store/hooks'
import { actions } from '@/store/uiSlice'
import { useMe } from '@/lib/queries'
import { C, SERIF } from '@/lib/ui'
import { Logo } from './Splash'

const icon = (d: React.ReactNode) => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
)
const ITEMS = [
  { href: '/dashboard', label: 'Home', icon: icon(<><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>) },
  { href: '/savings', label: 'Savings', icon: icon(<><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M16 12.5h1.5" /></>) },
  { href: '/reports', label: 'Reports', icon: icon(<path d="M5 20V10M12 20V4M19 20v-7" />) },
  { href: '/zakat', label: 'Zakat', icon: icon(<path d="M20 14.5A7 7 0 1 1 11 5a6 6 0 0 0 9 9.5z" />) },
]

export function Sidebar() {
  const dispatch = useAppDispatch()
  const router = useRouter()
  const path = usePathname() ?? ''
  const { data: user } = useMe()
  const name = user?.full_name ?? ''

  return (
    <aside className="rz-sidebar" style={{ width: 262, flexDirection: 'column', background: '#fff', borderRight: `1px solid ${C.border}`, padding: '26px 18px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '0 8px 28px' }}>
        <Logo size={38} />
        <div style={{ fontFamily: SERIF, fontSize: 25, letterSpacing: '-.01em' }}>Rizq</div>
      </div>

      <nav aria-label="Main">
        {ITEMS.map(item => {
          const active = path.startsWith(item.href)
          return (
            <button key={item.href} onClick={() => router.push(item.href)} aria-current={active ? 'page' : undefined}
              style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 13px', borderRadius: 13, fontSize: 15, cursor: 'pointer', marginBottom: 3, background: active ? '#EEF2EE' : 'transparent', color: active ? C.sage : C.ink, fontWeight: active ? 600 : 400, border: 'none', width: '100%', textAlign: 'left' }}>
              {item.icon}{item.label}
            </button>
          )
        })}
      </nav>

      <button onClick={() => dispatch(actions.openSheet())}
        style={{ marginTop: 18, background: C.sage, color: C.paper, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, borderRadius: 14, fontSize: 15, fontWeight: 600, cursor: 'pointer', border: 'none', width: '100%' }}>
        <span style={{ fontSize: 20, lineHeight: 1 }}>+</span> Log entry
      </button>

      <div style={{ flex: 1 }} />

      <button onClick={() => router.push('/settings')}
        style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '10px 11px', borderRadius: 14, cursor: 'pointer', background: path.startsWith('/settings') ? '#EEF2EE' : 'transparent', border: 'none', width: '100%', textAlign: 'left' }}>
        <div style={{ width: 38, height: 38, flexShrink: 0, borderRadius: '50%', background: C.sageLight, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.sage, fontWeight: 700 }}>
          {name.charAt(0).toUpperCase()}
        </div>
        <div style={{ overflow: 'hidden' }}>
          <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: C.ink }}>{name}</div>
          <div style={{ fontSize: 12, color: C.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.is_demo ? 'Demo account' : user?.email}</div>
        </div>
      </button>
    </aside>
  )
}
