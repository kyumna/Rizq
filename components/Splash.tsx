import { C } from '@/lib/ui'

export function Logo({ size = 60 }: { size?: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.3, background: C.sage, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <div style={{ width: size * 0.37, height: size * 0.37, border: `${Math.max(2, size * 0.042)}px solid ${C.sageLight}`, borderRadius: '50%', borderTopColor: 'transparent', transform: 'rotate(45deg)' }} />
    </div>
  )
}

export function Splash({ label }: { label?: string }) {
  return (
    <div className="rz-stage">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
        <div style={{ animation: 'rzSpin 1.1s ease-in-out infinite' }}><Logo size={52} /></div>
        {label && <div style={{ fontSize: 13, color: C.muted, maxWidth: 260, textAlign: 'center', lineHeight: 1.5 }}>{label}</div>}
      </div>
    </div>
  )
}
