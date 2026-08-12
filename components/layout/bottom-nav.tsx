'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, ArrowLeftRight, Wallet, Target, Settings } from 'lucide-react'

const items = [
  { href: '/dashboard',    label: 'Início',      icon: LayoutDashboard },
  { href: '/transactions', label: 'Transações',  icon: ArrowLeftRight },
  { href: '/accounts',     label: 'Contas',      icon: Wallet },
  { href: '/goals',        label: 'Metas',       icon: Target },
  { href: '/settings',     label: 'Config.',     icon: Settings },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#080814]/95 backdrop-blur-xl border-t border-white/[0.06]" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      <div className="flex items-center justify-around px-1 py-2">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-1 px-4 py-1.5 rounded-xl transition-all ${
                active ? 'text-indigo-400' : 'text-white/30 active:text-white/60'
              }`}
            >
              <Icon size={21} strokeWidth={active ? 2.5 : 1.8} />
              <span className={`text-[10px] font-medium ${active ? 'text-indigo-400' : 'text-white/30'}`}>
                {label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
