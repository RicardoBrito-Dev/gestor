import type { Metadata } from 'next'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { getGoals } from '@/services/goals'
import GoalsClient from './goals-client'
import { CardSkeleton } from '@/components/shared/skeleton'

export const metadata: Metadata = { title: 'Metas' }

export default async function GoalsPage() {
  return (
    <Suspense fallback={<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(3)].map((_,i)=><CardSkeleton key={i}/>)}</div>}>
      <GoalsData />
    </Suspense>
  )
}

async function GoalsData() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: member } = await supabase.from('household_members').select('household_id').eq('user_id', user!.id).single()
  const goals = await getGoals()
  return <GoalsClient goals={goals} householdId={member!.household_id} userId={user!.id} />
}
