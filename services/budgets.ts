import { createClient } from '@/lib/supabase/server'

export async function getBudget(month: number, year: number) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: member } = await supabase.from('household_members').select('household_id').eq('user_id', user.id).single()
  if (!member) return null

  const { data: budget } = await supabase
    .from('budgets')
    .select('*, budget_categories(*, category:categories(*))')
    .eq('household_id', member.household_id)
    .eq('month', month)
    .eq('year', year)
    .single()

  if (!budget) return null

  // Calc spent per category
  const start = `${year}-${String(month).padStart(2, '0')}-01`
  const lastDay = new Date(year, month, 0).getDate()
  const end = `${year}-${String(month).padStart(2, '0')}-${lastDay}`

  const { data: txs } = await supabase
    .from('transactions')
    .select('amount, category_id')
    .eq('type', 'expense')
    .eq('is_paid', true)
    .gte('date', start)
    .lte('date', end)

  const spentMap: Record<string, number> = {}
  ;(txs || []).forEach((t: any) => {
    if (t.category_id) spentMap[t.category_id] = (spentMap[t.category_id] || 0) + t.amount
  })

  return {
    ...budget,
    budget_categories: (budget.budget_categories || []).map((bc: any) => ({
      ...bc,
      spent_amount: spentMap[bc.category_id] || 0,
      percentage: bc.limit_amount > 0 ? Math.round(((spentMap[bc.category_id] || 0) / bc.limit_amount) * 100) : 0,
    })),
  }
}
