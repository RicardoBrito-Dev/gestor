'use client'

import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { LogOut } from 'lucide-react'

const pageTitles: Record<string, string> = {
  '/dashboard':    'Dashboard',
  '/transactions': 'Transações',
  '/accounts':     'Contas',
  '/cards':        'Cartões',
  '/recurring':    'Recorrentes',
  '/budgets':      'Orçamentos',
  '/goals':        'Metas',
  '/calendar':     'Calendário',
  '/reports':      'Relatórios',
  '/settings':     'Configurações',
}

interface HeaderProps {
  user: { id: string; email: string; profile: any; household: any }
}

export default function Header({ user }: HeaderProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  const title = pageTitles[pathname] || 'CasaFinance'
  const firstName = user.profile?.full_name?.split(' ')[0] || 'Usuário'

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Bom dia'
    if (h < 18) return 'Boa tarde'
    return 'Boa noite'
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <header className="sticky top-0 z-30 px-5 md:px-8 h-[65px] border-b border-white/[0.06] bg-[#080814]/90 backdrop-blur-xl flex items-center justify-between flex-shrink-0">
      {/* Left: greeting or title */}
      <div>
        {pathname === '/dashboard' ? (
          <div>
            <p className="text-[11px] font-medium text-white/30 leading-none">{greeting()},</p>
            <h1 className="text-base font-bold text-white mt-0.5">{firstName} 👋</h1>
          </div>
        ) : (
          <h1 className="text-base font-bold text-white">{title}</h1>
        )}
      </div>

      {/* Right: avatar + logout */}
      <div className="flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}
        >
          {firstName[0]?.toUpperCase()}
        </div>
        <button
          onClick={handleLogout}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-white/25 hover:text-red-400 hover:bg-red-500/10 transition-all"
          title="Sair"
        >
          <LogOut size={17} />
        </button>
      </div>
    </header>
  )
}
