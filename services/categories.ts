import { createClient } from '@/lib/supabase/server'

export async function getCategories(type?: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: member } = await supabase.from('household_members').select('household_id').eq('user_id', user.id).single()
  if (!member) return []

  let query = supabase
    .from('categories')
    .select('*')
    .eq('household_id', member.household_id)
    .order('name')

  if (type && type !== 'both') {
    query = query.in('type', [type, 'both'])
  }

  const { data } = await query
  return data || []
}
