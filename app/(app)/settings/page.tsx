import type { Metadata } from 'next'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import SettingsClient from './settings-client'
import { TableSkeleton } from '@/components/shared/skeleton'

export const metadata: Metadata = { title: 'Configurações' }

export default async function SettingsPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={4} />}>
      <SettingsData />
    </Suspense>
  )
}

async function SettingsData() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const [{ data: profile }, { data: member }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('household_members').select('*, household:households(*)').eq('user_id', user.id).single(),
  ])

  const { data: members } = await supabase
    .from('household_members')
    .select('*, profile:profiles!user_id(*)')
    .eq('household_id', member?.household_id || '')

  const { data: invitations } = await supabase
    .from('invitations')
    .select('*')
    .eq('household_id', member?.household_id || '')
    .eq('status', 'pending')

  return (
    <SettingsClient
      user={user}
      profile={profile}
      household={(member as any)?.household}
      members={members || []}
      invitations={invitations || []}
      role={member?.role || 'member'}
      householdId={member?.household_id || ''}
    />
  )
}
