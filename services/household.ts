import { createClient } from '@/lib/supabase/server'
import type { Household, HouseholdMember, Profile } from '@/types'

export async function getUserHousehold() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: member } = await supabase
    .from('household_members')
    .select('household_id, role')
    .eq('user_id', user.id)
    .single()

  if (!member) return null

  const { data: household } = await supabase
    .from('households')
    .select('*')
    .eq('id', member.household_id)
    .single()

  return household as Household | null
}

export async function getHouseholdMembers() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('household_members')
    .select(`
      *,
      profile:profiles!user_id(*)
    `)
    .order('created_at', { ascending: true })

  if (error) throw new Error(error.message)
  return data as (HouseholdMember & { profile: Profile })[]
}

export async function createHousehold(name: string) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Criar household
  const { data: household, error: householdError } = await supabase
    .from('households')
    .insert({ name })
    .select('*')
    .single()

  if (householdError) throw new Error(householdError.message)

  // Adicionar usuário como owner
  const { error: memberError } = await supabase
    .from('household_members')
    .insert({
      household_id: household.id,
      user_id: user.id,
      role: 'owner',
    })

  if (memberError) throw new Error(memberError.message)

  // Criar categorias padrão via RPC
  await supabase.rpc('create_default_categories', {
    p_household_id: household.id,
  })

  return household as Household
}

export async function createInvitation(householdId: string, email?: string) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('invitations')
    .insert({
      household_id: householdId,
      invited_by: user.id,
      email: email || null,
    })
    .select('*')
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function acceptInvitation(token: string) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Buscar convite válido
  const { data: invitation, error: inviteError } = await supabase
    .from('invitations')
    .select('*')
    .eq('token', token)
    .eq('status', 'pending')
    .gt('expires_at', new Date().toISOString())
    .single()

  if (inviteError || !invitation) throw new Error('Convite inválido ou expirado')

  // Verificar se já é membro
  const { data: existingMember } = await supabase
    .from('household_members')
    .select('id')
    .eq('household_id', invitation.household_id)
    .eq('user_id', user.id)
    .single()

  if (existingMember) throw new Error('Você já é membro desta Casa')

  // Adicionar como membro
  const { error: memberError } = await supabase
    .from('household_members')
    .insert({
      household_id: invitation.household_id,
      user_id: user.id,
      role: 'member',
    })

  if (memberError) throw new Error(memberError.message)

  // Marcar convite como aceito
  await supabase
    .from('invitations')
    .update({ status: 'accepted' })
    .eq('id', invitation.id)

  return invitation.household_id
}
