import type { Metadata } from 'next'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { getTransactions } from '@/services/transactions'
import { getAccounts } from '@/services/accounts'
import { getCategories } from '@/services/categories'
import TransactionsClient from './transactions-client'
import { TableSkeleton } from '@/components/shared/skeleton'

export const metadata: Metadata = { title: 'Transações' }

export default async function TransactionsPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={8} />}>
      <TransactionsData />
    </Suspense>
  )
}

async function TransactionsData() {
  const [transactions, accounts, categories] = await Promise.all([
    getTransactions({ limit: 50 }),
    getAccounts(),
    getCategories(),
  ])

  // Get household_id
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: member } = await supabase
    .from('household_members').select('household_id').eq('user_id', user!.id).single()

  return (
    <TransactionsClient
      initialTransactions={transactions}
      accounts={accounts}
      categories={categories}
      householdId={member!.household_id}
      userId={user!.id}
    />
  )
}
