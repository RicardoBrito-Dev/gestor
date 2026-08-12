import { createClient } from '@/lib/supabase/server'

export async function getAccounts() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: member } = await supabase.from('household_members').select('household_id').eq('user_id', user.id).single()
  if (!member) return []

  const { data } = await supabase
    .from('accounts')
    .select('*')
    .eq('household_id', member.household_id)
    .eq('is_active', true)
    .order('created_at')

  return data || []
}

export async function getAccountsWithBalance() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: member } = await supabase.from('household_members').select('household_id').eq('user_id', user.id).single()
  if (!member) return []

  const { data: accounts } = await supabase
    .from('accounts')
    .select('*')
    .eq('household_id', member.household_id)
    .eq('is_active', true)
    .order('created_at')

  if (!accounts?.length) return []

  // Calculate balance from transactions
  const { data: transactions } = await supabase
    .from('transactions')
    .select('account_id, type, amount')
    .eq('household_id', member.household_id)
    .eq('is_paid', true)
    .in('account_id', accounts.map(a => a.id))

  const balanceMap: Record<string, number> = {}
  accounts.forEach(a => { balanceMap[a.id] = a.initial_balance })

  ;(transactions || []).forEach((t: any) => {
    if (!t.account_id) return
    if (t.type === 'income') balanceMap[t.account_id] += t.amount
    else if (t.type === 'expense') balanceMap[t.account_id] -= t.amount
  })

  return accounts.map(a => ({ ...a, current_balance: balanceMap[a.id] ?? a.initial_balance }))
}

export async function getTotalBalance(): Promise<number> {
  const accounts = await getAccountsWithBalance()
  return accounts.reduce((s, a) => s + ((a as any).current_balance ?? a.initial_balance), 0)
}
