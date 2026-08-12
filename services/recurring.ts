import { createClient } from '@/lib/supabase/server'

export async function getRecurringTransactions() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: member } = await supabase.from('household_members').select('household_id').eq('user_id', user.id).single()
  if (!member) return []

  const { data } = await supabase
    .from('recurring_transactions')
    .select('*, category:categories(*), account:accounts(*)')
    .eq('household_id', member.household_id)
    .eq('is_active', true)
    .order('due_day', { ascending: true, nullsFirst: false })

  const today = new Date()
  const todayDay = today.getDate()

  return (data || []).map(r => {
    let days_until_due: number | undefined

    if (r.due_day !== null && r.due_day !== undefined && r.frequency === 'monthly') {
      const dueDate = new Date(today.getFullYear(), today.getMonth(), r.due_day)
      if (r.due_day < todayDay) dueDate.setMonth(dueDate.getMonth() + 1)
      const diff = Math.round((dueDate.getTime() - today.setHours(0,0,0,0)) / (1000 * 60 * 60 * 24))
      days_until_due = diff
    }

    return { ...r, days_until_due }
  })
}
