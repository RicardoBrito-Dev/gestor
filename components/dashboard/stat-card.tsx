import { formatCurrency } from '@/utils/currency'
import { TrendingUp, TrendingDown, LucideIcon } from 'lucide-react'

interface StatCardProps {
  title: string
  value: number
  type?: 'balance' | 'income' | 'expense' | 'neutral'
  subtitle?: string
  icon?: LucideIcon
  trend?: number
}

const typeConfig = {
  balance: { gradient: 'linear-gradient(135deg, #4f46e5, #7c3aed)', textColor: 'text-white' },
  income: { gradient: 'linear-gradient(135deg, #059669, #10b981)', textColor: 'text-emerald-400' },
  expense: { gradient: 'linear-gradient(135deg, #dc2626, #ef4444)', textColor: 'text-red-400' },
  neutral: { gradient: 'linear-gradient(135deg, #374151, #4b5563)', textColor: 'text-[#b0b0c8]' },
}

export function StatCard({ title, value, type = 'neutral', subtitle, icon: Icon, trend }: StatCardProps) {
  const config = typeConfig[type]

  return (
    <div className="glass-card p-5 relative overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:border-white/15 hover:shadow-lg hover:shadow-indigo-500/[0.02] group">
      {/* Background glow */}
      <div
        className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-10 blur-2xl"
        style={{ background: config.gradient, transform: 'translate(30%, -30%)' }}
      />

      <div className="relative">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-medium text-[#8080a0] uppercase tracking-wider">{title}</p>
          {Icon && (
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${config.gradient}22` }}>
              <Icon size={16} style={{ color: type === 'income' ? '#10b981' : type === 'expense' ? '#ef4444' : '#818cf8' }} />
            </div>
          )}
        </div>

        <p className={`text-2xl font-bold ${config.textColor}`}>
          {formatCurrency(value)}
        </p>

        {(subtitle || trend !== undefined) && (
          <div className="flex items-center gap-2 mt-2">
            {trend !== undefined && (
              <span className={`flex items-center gap-1 text-xs font-medium ${trend >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {Math.abs(trend).toFixed(1)}%
              </span>
            )}
            {subtitle && <p className="text-xs text-[#5a5a7a]">{subtitle}</p>}
          </div>
        )}
      </div>
    </div>
  )
}
