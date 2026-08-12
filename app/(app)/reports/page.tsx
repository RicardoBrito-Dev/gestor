import type { Metadata } from 'next'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { getMonthlySummary, getCategoryBreakdown, getLast6MonthsData } from '@/services/transactions'
import ReportsClient from './reports-client'
import { DashboardSkeleton } from '@/components/shared/skeleton'

export const metadata: Metadata = { title: 'Relatórios' }

export default async function ReportsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <ReportsData />
    </Suspense>
  )
}

async function ReportsData() {
  const now = new Date()
  const [summary, categoryData, chartData] = await Promise.all([
    getMonthlySummary(now.getMonth() + 1, now.getFullYear()),
    getCategoryBreakdown(now.getMonth() + 1, now.getFullYear()),
    getLast6MonthsData(),
  ])

  return <ReportsClient summary={summary} categoryData={categoryData} chartData={chartData} />
}
