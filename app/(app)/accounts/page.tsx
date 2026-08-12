import type { Metadata } from 'next'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { getAccountsWithBalance } from '@/services/accounts'
import AccountsClient from './accounts-client'
import { CardSkeleton } from '@/components/shared/skeleton'

export const metadata: Metadata = { title: 'Contas' }

export default async function AccountsPage() {
  return (
    <Suspense fallback={<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(3)].map((_,i)=><CardSkeleton key={i}/>)}</div>}>
      <AccountsData />
    </Suspense>
  )
}

async function AccountsData() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: member } = await supabase.from('household_members').select('household_id').eq('user_id', user!.id).single()
  const accounts = await getAccountsWithBalance()

  return <AccountsClient accounts={accounts} householdId={member!.household_id} userId={user!.id} />
}
