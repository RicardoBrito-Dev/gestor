'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Household, HouseholdMember, Profile } from '@/types'

export function useHousehold() {
  const [household, setHousehold] = useState<Household | null>(null)
  const [members, setMembers] = useState<(HouseholdMember & { profile: Profile })[]>([])
  const [loading, setLoading] = useState(true)

  const supabase = createClient()

  useEffect(() => {
    async function load() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const { data: member } = await supabase
          .from('household_members')
          .select('household_id')
          .eq('user_id', user.id)
          .single()

        if (!member) return

        const { data: hh } = await supabase
          .from('households')
          .select('*')
          .eq('id', member.household_id)
          .single()

        if (hh) setHousehold(hh as Household)

        const { data: membersData } = await supabase
          .from('household_members')
          .select('*, profile:profiles!user_id(*)')
          .eq('household_id', member.household_id)

        if (membersData) setMembers(membersData as any)
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  return { household, members, loading }
}
