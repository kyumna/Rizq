'use client'
import { useEffect, useState } from 'react'
import { Provider } from 'react-redux'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { makeStore } from './index'
import { registerServiceWorker } from '@/lib/push'

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [store] = useState(makeStore)
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true } } }),
  )

  useEffect(() => {
    registerServiceWorker()
  }, [])

  return (
    <Provider store={store}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </Provider>
  )
}
