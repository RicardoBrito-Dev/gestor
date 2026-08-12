'use client'

import { useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Transaction } from '@/types'

export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  const fetchTransactions = useCallback(async (filters?: {
    type?: string
    start_date?: string
    end_date?: string
    search?: string
    limit?: number
  }) => {
    setLoading(true)
    setError(null)

    try {
      let query = supabase
        .from('transactions')
        .select(`
          *,
          category:categories(*),
          account:accounts(*),
          creator:profiles!created_by(*)
        `)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })

      if (filters?.type) query = query.eq('type', filters.type)
      if (filters?.start_date) query = query.gte('date', filters.start_date)
      if (filters?.end_date) query = query.lte('date', filters.end_date)
      if (filters?.search) query = query.ilike('description', `%${filters.search}%`)
      if (filters?.limit) query = query.limit(filters.limit)

      const { data, error } = await query
      if (error) throw error
      setTransactions((data || []) as Transaction[])
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const deleteTransaction = useCallback(async (id: string) => {
    const { error } = await supabase.from('transactions').delete().eq('id', id)
    if (error) throw error
    setTransactions(prev => prev.filter(t => t.id !== id))
  }, [])

  return { transactions, loading, error, fetchTransactions, deleteTransaction, setTransactions }
}
