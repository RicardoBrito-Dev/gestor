import type { Metadata } from 'next'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { getCreditCardsWithUsage } from '@/services/cards'
import { getCategories } from '@/services/categories'
import CardsClient from './cards-client'
import { CardSkeleton } from '@/components/shared/skeleton'

export const metadata: Metadata = { title: 'Cartões' }

export default async function CardsPage() {
  return (
    <Suspense fallback={<div className="grid sm:grid-cols-2 gap-4">{[...Array(2)].map((_,i)=><CardSkeleton key={i}/>)}</div>}>
      <CardsData />
    </Suspense>
  )
}

async function CardsData() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: member } = await supabase.from('household_members').select('household_id').eq('user_id', user!.id).single()
  const [cards, categories] = await Promise.all([getCreditCardsWithUsage(), getCategories()])
  return <CardsClient cards={cards} categories={categories} householdId={member!.household_id} userId={user!.id} />
}
