'use client'
import { useId } from 'react'
import { C } from '@/lib/ui'

const labelStyle: React.CSSProperties = { fontSize: 12, letterSpacing: '0.06em', textTransform: 'uppercase', color: C.muted, fontWeight: 600 }
export const inputStyle: React.CSSProperties = { width: '100%', background: '#fff', border: `1px solid ${C.line}`, borderRadius: 14, padding: '15px 16px', fontSize: 15, color: C.ink, outline: 'none' }

export function Field({ label, error, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const id = useId()
  return (
    <div style={{ marginBottom: 16 }}>
      <label htmlFor={id} style={labelStyle}>{label}</label>
      <input id={id} {...props} style={{ ...inputStyle, margin: '7px 0 0', ...(error ? { borderColor: C.expense } : {}), ...props.style }} />
      {error && <div style={{ fontSize: 12, color: C.expense, marginTop: 5 }}>{error}</div>}
    </div>
  )
}

export function PrimaryButton({ children, style, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props}
      style={{ background: C.sage, color: C.paper, textAlign: 'center', padding: 17, borderRadius: 16, fontSize: 16, fontWeight: 600, cursor: 'pointer', border: 'none', width: '100%', ...style }}>
      {children}
    </button>
  )
}

export function SecondaryButton({ children, style, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props}
      style={{ background: '#fff', border: `1px solid ${C.line}`, color: C.ink, textAlign: 'center', padding: 16, borderRadius: 16, fontSize: 15, fontWeight: 600, cursor: 'pointer', width: '100%', ...style }}>
      {children}
    </button>
  )
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div role="alert" style={{ background: '#F8EBE7', border: '1px solid #EBCFC8', color: '#7C3A2E', borderRadius: 12, padding: '11px 14px', fontSize: 13.5, lineHeight: 1.45, marginBottom: 16 }}>
      {message}
    </div>
  )
}

export function MoneyInput({ value, onChange, label, optional, currency = 'Rs', tint }: { value: string; onChange: (v: string) => void; label: string; optional?: boolean; currency?: string; tint?: string }) {
  const id = useId()
  return (
    <div style={{ marginBottom: 18 }}>
      <label htmlFor={id} style={{ fontSize: 13, fontWeight: 600 }}>
        {label} {optional && <span style={{ color: '#9A988C', fontWeight: 400 }}>(optional)</span>}
      </label>
      <div style={{ position: 'relative', marginTop: 8 }}>
        <span style={{ position: 'absolute', left: 16, top: 15, color: '#9A988C', fontSize: 15, pointerEvents: 'none' }}>{currency}</span>
        <input id={id} inputMode="numeric" value={value} onChange={e => onChange(e.target.value.replace(/[^\d]/g, '').slice(0, 12))} placeholder="0"
          style={{ width: '100%', background: '#fff', border: `1px solid ${tint ?? C.line}`, borderRadius: 14, padding: '14px 16px 14px 46px', fontSize: 16, fontWeight: 600, outline: 'none' }} />
      </div>
    </div>
  )
}
