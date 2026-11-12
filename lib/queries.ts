'use client'
import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, auth } from './api'
import { makeMoney } from './ui'
import type { Txn } from './types'

export const useMe = () =>
  useQuery({ queryKey: ['me'], queryFn: api.me, retry: false, staleTime: 60_000, enabled: typeof window !== 'undefined' && !!auth.get() })

export const useDashboard = () =>
  useQuery({ queryKey: ['dashboard'], queryFn: api.dashboard, enabled: typeof window !== 'undefined' && !!auth.get() })

export const useMonth = (year: number, month: number) =>
  useQuery({ queryKey: ['month', year, month], queryFn: () => api.monthDetail(year, month) })

export const useZakat = () => useQuery({ queryKey: ['zakat'], queryFn: api.zakatStatus })
export const useZakatRecords = () => useQuery({ queryKey: ['zakat-records'], queryFn: api.zakatRecords })

export type MonthTxn = Txn & { type: 'income' | 'expense'; label: string }

export const useMonthTxns = (year: number, month: number) =>
  useQuery({
    queryKey: ['txns', year, month],
    queryFn: async (): Promise<MonthTxn[]> => {
      const [e, i] = await Promise.all([
        api.expenses({ year, month, page_size: 200 }),
        api.incomes({ year, month, page_size: 200 }),
      ])
      const all: MonthTxn[] = [
        ...e.items.map(t => ({ ...t, type: 'expense' as const, label: t.category ?? 'Expense' })),
        ...i.items.map(t => ({ ...t, type: 'income' as const, label: t.source ?? 'Income' })),
      ]
      return all.sort((a, b) => (a.date === b.date ? b.created_at.localeCompare(a.created_at) : b.date.localeCompare(a.date)))
    },
  })

/** Currency-aware formatters, taken from the signed-in user's profile. */
export function useMoney() {
  const { data } = useMe()
  const currency = data?.currency ?? 'PKR'
  return useMemo(() => makeMoney(currency), [currency])
}

export function useInvalidateAll() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries()
}

export function useUpdateMe() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.updateMe,
    onSuccess: user => {
      qc.setQueryData(['me'], user)
      qc.invalidateQueries()
    },
  })
}
