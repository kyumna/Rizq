'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { auth } from '@/lib/api'
import { Splash } from '@/components/Splash'

export default function RootPage() {
  const router = useRouter()
  useEffect(() => {
    router.replace(auth.get() ? '/dashboard' : '/login')
  }, [router])
  return <Splash />
}
