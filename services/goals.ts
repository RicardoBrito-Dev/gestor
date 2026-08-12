import { createClient } from '@/lib/supabase/server'

export async function getGoals() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: member } = await supabase.from('household_members').select('household_id').eq('user_id', user.id).single()
  if (!member) return []

  const { data } = await supabase
    .from('goals')
    .select('*')
    .eq('household_id', member.household_id)
    .order('created_at', { ascending: false })

  return (data || []).map(goal => {
    const pct = goal.target_amount > 0
      ? Math.min(Math.round((goal.current_amount / goal.target_amount) * 100), 100)
      : 0

    const remaining = Math.max(0, goal.target_amount - goal.current_amount)

    // Monthly needed calculation
    let monthly_needed: number | null = null
    if (goal.target_date && !goal.is_completed) {
      const now = new Date()
      const target = new Date(goal.target_date + 'T00:00:00')
      const months = (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth())
      if (months > 0) monthly_needed = Math.ceil(remaining / months)
    }

    return { ...goal, progress_percentage: pct, remaining_amount: remaining, monthly_needed }
  })
}
