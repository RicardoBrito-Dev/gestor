import type { Metadata } from 'next'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { getBudget } from '@/services/budgets'
import { getCategories } from '@/services/categories'
import BudgetsClient from './budgets-client'
import { TableSkeleton } from '@/components/shared/skeleton'

export const metadata: Metadata = { title: 'Orçamentos' }

export default async function BudgetsPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={4} />}>
      <BudgetsData />
    </Suspense>
  )
}

async function BudgetsData() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: member } = await supabase.from('household_members').select('household_id').eq('user_id', user!.id).single()

  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()

  const [budget, categories] = await Promise.all([
    getBudget(month, year),
    getCategories('expense'),
  ])

  return (
    <BudgetsClient
      budget={budget}
      categories={categories}
      householdId={member!.household_id}
      currentMonth={month}
      currentYear={year}
    />
  )
}
