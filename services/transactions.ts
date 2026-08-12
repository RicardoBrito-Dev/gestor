import { createClient } from '@/lib/supabase/server'

export async function getTransactions(opts: {
  limit?: number
  start_date?: string
  end_date?: string
  type?: 'income' | 'expense' | 'transfer'
} = {}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: member } = await supabase
    .from('household_members').select('household_id').eq('user_id', user.id).single()
  if (!member) return []

  let query = supabase
    .from('transactions')
    .select('*, category:categories(*), account:accounts(*), creator:profiles!created_by(*)')
    .eq('household_id', member.household_id)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })

  if (opts.type) query = query.eq('type', opts.type)
  if (opts.start_date) query = query.gte('date', opts.start_date)
  if (opts.end_date) query = query.lte('date', opts.end_date)
  if (opts.limit) query = query.limit(opts.limit)

  const { data } = await query
  return data || []
}

export async function getMonthlySummary(month?: number, year?: number) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { income: 0, expenses: 0, balance: 0, predicted_balance: 0 }

  const now = new Date()
  const m = month || now.getMonth() + 1
  const y = year || now.getFullYear()

  const start = `${y}-${String(m).padStart(2, '0')}-01`
  const lastDay = new Date(y, m, 0).getDate()
  const end = `${y}-${String(m).padStart(2, '0')}-${lastDay}`

  const { data } = await supabase
    .from('transactions')
    .select('type, amount, is_paid')
    .gte('date', start)
    .lte('date', end)

  const income = (data || []).filter(t => t.type === 'income' && t.is_paid).reduce((s, t) => s + t.amount, 0)
  const expenses = (data || []).filter(t => t.type === 'expense' && t.is_paid).reduce((s, t) => s + t.amount, 0)
  const pendingIncome = (data || []).filter(t => t.type === 'income' && !t.is_paid).reduce((s, t) => s + t.amount, 0)
  const pendingExpenses = (data || []).filter(t => t.type === 'expense' && !t.is_paid).reduce((s, t) => s + t.amount, 0)

  return {
    income,
    expenses,
    balance: income - expenses,
    predicted_balance: (income + pendingIncome) - (expenses + pendingExpenses),
  }
}

export async function getCategoryBreakdown(month?: number, year?: number) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const now = new Date()
  const m = month || now.getMonth() + 1
  const y = year || now.getFullYear()
  const start = `${y}-${String(m).padStart(2, '0')}-01`
  const lastDay = new Date(y, m, 0).getDate()
  const end = `${y}-${String(m).padStart(2, '0')}-${lastDay}`

  const { data } = await supabase
    .from('transactions')
    .select('amount, category:categories(id, name, icon, color)')
    .eq('type', 'expense')
    .eq('is_paid', true)
    .gte('date', start)
    .lte('date', end)

  const map: Record<string, { name: string; value: number; color: string; icon: string }> = {}

  ;(data || []).forEach((t: any) => {
    const catId = t.category?.id || 'no-category'
    const catName = t.category?.name || 'Sem categoria'
    const catColor = t.category?.color || '#6366f1'
    const catIcon = t.category?.icon || '📦'

    if (!map[catId]) map[catId] = { name: catName, value: 0, color: catColor, icon: catIcon }
    map[catId].value += t.amount
  })

  return Object.values(map).sort((a, b) => b.value - a.value)
}

export async function getLast6MonthsData() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const months = []
  const now = new Date()

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const m = d.getMonth() + 1
    const y = d.getFullYear()
    const start = `${y}-${String(m).padStart(2, '0')}-01`
    const lastDay = new Date(y, m, 0).getDate()
    const end = `${y}-${String(m).padStart(2, '0')}-${lastDay}`

    const { data } = await supabase
      .from('transactions')
      .select('type, amount')
      .gte('date', start)
      .lte('date', end)
      .in('type', ['income', 'expense'])

    const income = (data || []).filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
    const expenses = (data || []).filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)

    months.push({
      month: d.toLocaleDateString('pt-BR', { month: 'short' }),
      income,
      expenses,
    })
  }

  return months
}
