import type { Metadata } from 'next'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { getRecurringTransactions } from '@/services/recurring'
import { getAccounts } from '@/services/accounts'
import { getCategories } from '@/services/categories'
import RecurringClient from './recurring-client'
import { TableSkeleton } from '@/components/shared/skeleton'

export const metadata: Metadata = { title: 'Recorrentes' }

export default async function RecurringPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={5} />}>
      <RecurringData />
    </Suspense>
  )
}

async function RecurringData() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: member } = await supabase.from('household_members').select('household_id').eq('user_id', user!.id).single()
  const [recurring, accounts, categories] = await Promise.all([getRecurringTransactions(), getAccounts(), getCategories()])
  return <RecurringClient recurring={recurring} accounts={accounts} categories={categories} householdId={member!.household_id} userId={user!.id} />
}
