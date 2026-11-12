'use client'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { api, auth } from './api'
import type { AuthResult } from './types'

export function useSession() {
  const router = useRouter()
  const qc = useQueryClient()

  /** Store a fresh login/registration and go to the right screen. */
  const start = (res: AuthResult) => {
    auth.set(res.access_token)
    qc.clear()
    qc.setQueryData(['me'], res.user)
    router.replace(res.user.onboarding_complete ? '/dashboard' : '/setup')
  }

  const end = async () => {
    try { await api.logout() } catch { /* token may already be invalid */ }
    auth.clear()
    qc.clear()
    router.replace('/login')
  }

  return { start, end }
}
