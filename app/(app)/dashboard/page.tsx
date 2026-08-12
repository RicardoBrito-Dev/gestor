import { Suspense } from 'react'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { getMonthlySummary, getCategoryBreakdown, getLast6MonthsData } from '@/services/transactions'
import { getAccountsWithBalance, getTotalBalance } from '@/services/accounts'
import { getRecurringTransactions } from '@/services/recurring'
import { getGoals } from '@/services/goals'
import { getCreditCardsWithUsage } from '@/services/cards'
import DashboardClient from './dashboard-client'
import { DashboardSkeleton } from '@/components/shared/skeleton'

export const metadata: Metadata = { title: 'Dashboard' }

export default async function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardData />
    </Suspense>
  )
}

async function DashboardData() {
  const [
    summary,
    categoryData,
    chartData,
    accounts,
    totalBalance,
    recurring,
    goals,
    cards,
  ] = await Promise.all([
    getMonthlySummary(),
    getCategoryBreakdown(),
    getLast6MonthsData(),
    getAccountsWithBalance(),
    getTotalBalance(),
    getRecurringTransactions(),
    getGoals(),
    getCreditCardsWithUsage(),
  ])

  const upcomingBills = recurring
    .filter(r => r.days_until_due !== undefined && r.days_until_due! <= 7 && r.days_until_due! >= 0)
    .sort((a, b) => (a.days_until_due || 0) - (b.days_until_due || 0))

  return (
    <DashboardClient
      summary={summary}
      categoryData={categoryData}
      chartData={chartData}
      accounts={accounts}
      totalBalance={totalBalance}
      upcomingBills={upcomingBills}
      goals={goals.slice(0, 3)}
      cards={cards}
    />
  )
}
