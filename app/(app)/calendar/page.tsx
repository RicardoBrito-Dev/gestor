import type { Metadata } from 'next'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { getTransactions } from '@/services/transactions'
import { getRecurringTransactions } from '@/services/recurring'
import CalendarClient from './calendar-client'

export const metadata: Metadata = { title: 'Calendário' }

export default async function CalendarPage() {
  return (
    <Suspense fallback={<div className="glass-card p-8 animate-pulse h-96" />}>
      <CalendarData />
    </Suspense>
  )
}

async function CalendarData() {
  const now = new Date()
  const start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const end = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${lastDay}`

  const [transactions, recurring] = await Promise.all([
    getTransactions({ start_date: start, end_date: end }),
    getRecurringTransactions(),
  ])

  return <CalendarClient transactions={transactions} recurring={recurring} />
}
