import { createClient } from '@/lib/supabase/server'

export async function getCreditCardsWithUsage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: member } = await supabase.from('household_members').select('household_id').eq('user_id', user.id).single()
  if (!member) return []

  const { data: cards } = await supabase
    .from('credit_cards')
    .select('*')
    .eq('household_id', member.household_id)
    .eq('is_active', true)
    .order('created_at')

  if (!cards?.length) return []

  // Current billing cycle: closing day logic
  const now = new Date()

  const cardsWithUsage = await Promise.all(cards.map(async card => {
    // Find current cycle start
    const closingDay = card.closing_day
    let cycleStart: Date
    let cycleEnd: Date

    if (now.getDate() <= closingDay) {
      // Cycle started last month
      cycleStart = new Date(now.getFullYear(), now.getMonth() - 1, closingDay + 1)
      cycleEnd = new Date(now.getFullYear(), now.getMonth(), closingDay)
    } else {
      cycleStart = new Date(now.getFullYear(), now.getMonth(), closingDay + 1)
      cycleEnd = new Date(now.getFullYear(), now.getMonth() + 1, closingDay)
    }

    const { data: installments } = await supabase
      .from('installments')
      .select('amount')
      .eq('household_id', member.household_id)
      .eq('is_paid', false)
      .gte('due_date', cycleStart.toISOString().split('T')[0])
      .lte('due_date', cycleEnd.toISOString().split('T')[0])

    // Get card_transactions within cycle
    const { data: cardTxs } = await supabase
      .from('card_transactions')
      .select('total_amount')
      .eq('card_id', card.id)
      .gte('date', cycleStart.toISOString().split('T')[0])
      .lte('date', cycleEnd.toISOString().split('T')[0])

    const usedFromInstallments = (installments || []).reduce((s, i) => s + i.amount, 0)
    const used_amount = usedFromInstallments
    const available_amount = Math.max(0, card.limit_amount - used_amount)

    return { ...card, used_amount, available_amount }
  }))

  return cardsWithUsage
}
