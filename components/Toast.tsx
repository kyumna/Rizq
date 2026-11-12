'use client'
import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { actions } from '@/store/uiSlice'

export function Toast() {
  const dispatch = useAppDispatch()
  const toast = useAppSelector(s => s.ui.toast)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => dispatch(actions.clearToast()), 2600)
    return () => clearTimeout(t)
  }, [toast, dispatch])

  if (!toast) return null
  return (
    <div role="status" aria-live="polite"
      style={{ position: 'absolute', left: '50%', bottom: 100, transform: 'translateX(-50%)', background: '#21261F', color: '#F4F1EA', padding: '12px 20px', borderRadius: 99, fontSize: 14, fontWeight: 500, zIndex: 40, maxWidth: 'calc(100% - 32px)', textAlign: 'center' }}
      className="animate-rzUp">
      {toast}
    </div>
  )
}
