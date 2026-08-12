'use client'

import { useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Account } from '@/types'

export function useAccounts() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [loading, setLoading] = useState(false)

  const supabase = createClient()

  const fetchAccounts = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('accounts')
        .select('*')
        .eq('is_active', true)
        .order('created_at')

      if (error) throw error
      setAccounts((data || []) as Account[])
    } finally {
      setLoading(false)
    }
  }, [])

  return { accounts, loading, fetchAccounts, setAccounts }
}
