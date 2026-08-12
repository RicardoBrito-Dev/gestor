'use client'

import { useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Category } from '@/types'

export function useCategories(type?: 'income' | 'expense') {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)

  const supabase = createClient()

  const fetchCategories = useCallback(async () => {
    setLoading(true)
    try {
      let query = supabase
        .from('categories')
        .select('*')
        .order('name')

      if (type) {
        query = query.or(`type.eq.${type},type.eq.both`)
      }

      const { data, error } = await query
      if (error) throw error
      setCategories((data || []) as Category[])
    } finally {
      setLoading(false)
    }
  }, [type])

  return { categories, loading, fetchCategories }
}
