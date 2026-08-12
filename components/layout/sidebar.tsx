'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, ArrowLeftRight, Wallet, CreditCard,
  Repeat2, PieChart, Target, Calendar, BarChart3, Settings, Home
} from 'lucide-react'

const navItems = [
  { href: '/dashboard',    label: 'Dashboard',     icon: LayoutDashboard },
  { href: '/transactions', label: 'Transações',     icon: ArrowLeftRight },
  { href: '/accounts',     label: 'Contas',         icon: Wallet },
  { href: '/cards',        label: 'Cartões',        icon: CreditCard },
  { href: '/recurring',    label: 'Recorrentes',    icon: Repeat2 },
  { href: '/budgets',      label: 'Orçamentos',     icon: PieChart },
  { href: '/goals',        label: 'Metas',          icon: Target },
  { href: '/calendar',     label: 'Calendário',     icon: Calendar },
  { href: '/reports',      label: 'Relatórios',     icon: BarChart3 },
  { href: '/settings',     label: 'Configurações',  icon: Settings },
]

interface SidebarProps {
  user: { id: string; email: string; profile: any; household: any; role: string }
}

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname()

  return (
    <aside className="hidden md:flex h-screen w-64 flex-shrink-0 flex-col bg-[#080814] border-r border-white/[0.06] sticky top-0">
      {/* Logo */}
      <div className="px-6 py-6 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md shadow-indigo-500/10"
            style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}
          >
            <Home size={18} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-white text-sm leading-tight tracking-wide truncate">
              {user.household?.name || 'CasaFinance'}
            </p>
            <p className="text-[11px] text-white/30 truncate mt-1">
              {user.profile?.full_name || user.email}
            </p>
          </div>
        </div>
      </div>

      {/* Nav with better spacing */}
      <nav className="flex-1 px-4 py-8 overflow-y-auto space-y-3">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                active
                  ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-md shadow-indigo-500/5'
                  : 'text-white/40 hover:text-white/80 hover:bg-white/[0.03]'
              }`}
            >
              <Icon size={18} className={active ? 'text-indigo-400' : 'text-white/30'} />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* User footer */}
      <div className="px-4 py-4 border-t border-white/[0.06]">
        <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold text-white flex-shrink-0 shadow-sm"
            style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}
          >
            {(user.profile?.full_name || user.email || '?')[0].toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white/90 truncate">
              {user.profile?.full_name || 'Usuário'}
            </p>
            <p className="text-[10px] text-white/30 mt-0.5">
              {user.role === 'owner' ? '👑 Proprietário' : '👤 Membro'}
            </p>
          </div>
        </div>
      </div>
    </aside>
  )
}
