import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Sidebar from '@/components/layout/sidebar'
import BottomNav from '@/components/layout/bottom-nav'
import Header from '@/components/layout/header'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: member } = await supabase
    .from('household_members')
    .select('household_id, role')
    .eq('user_id', user.id)
    .single()

  if (!member) redirect('/onboarding')

  const [{ data: profile }, { data: household }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('households').select('*').eq('id', member.household_id).single(),
  ])

  const userData = { id: user.id, email: user.email || '', profile, household, role: member.role }

  return (
    <div className="flex min-h-dvh bg-[#070712] w-full relative overflow-hidden">
      {/* Premium ambient glow effects */}
      <div
        className="absolute top-[-10%] right-[10%] w-[600px] h-[600px] rounded-full pointer-events-none opacity-[0.03] blur-[120px]"
        style={{ background: 'radial-gradient(circle, #4f46e5 0%, transparent 70%)' }}
      />
      <div
        className="absolute bottom-[20%] left-[20%] w-[500px] h-[500px] rounded-full pointer-events-none opacity-[0.02] blur-[100px]"
        style={{ background: 'radial-gradient(circle, #7c3aed 0%, transparent 70%)' }}
      />

      {/* Sidebar - Desktop */}
      <Sidebar user={userData} />

      {/* Main Container - Pushed to the right of the sidebar on desktop natively */}
      <div className="flex-1 flex flex-col min-h-dvh min-w-0 w-full relative z-10">
        <Header user={userData} />
        
        {/* Centered responsive main content area */}
        <main className="flex-1 px-4 md:px-8 py-8 pb-28 md:pb-8 w-full max-w-[1400px] mx-auto animate-fade-in">
          {children}
        </main>
      </div>

      {/* Bottom Nav - Mobile */}
      <BottomNav />
    </div>
  )
}
