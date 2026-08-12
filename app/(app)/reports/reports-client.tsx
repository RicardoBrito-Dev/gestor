'use client'

import { MonthlyBarChart, CategoryPieChart } from '@/components/charts/dashboard-charts'
import { formatCurrency } from '@/utils/currency'
import { getMonthName } from '@/utils/date'
import { TrendingUp, TrendingDown, DollarSign, BarChart3 } from 'lucide-react'

interface ReportsClientProps {
  summary: { income: number; expenses: number; balance: number; predicted_balance: number }
  categoryData: { name: string; value: number; color: string; icon: string }[]
  chartData: { month: string; income: number; expenses: number }[]
}

export default function ReportsClient({ summary, categoryData, chartData }: ReportsClientProps) {
  const now = new Date()
  const monthName = getMonthName(now.getMonth() + 1)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h2 className="text-base font-semibold text-white capitalize">Relatório — {monthName} {now.getFullYear()}</h2>
        <p className="text-xs text-[#5a5a7a] mt-0.5">Visão geral das suas finanças</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="glass-card p-4">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center mb-3"><TrendingUp size={16} className="text-emerald-400" /></div>
          <p className="text-xs text-[#5a5a7a] mb-1">Receitas</p>
          <p className="text-xl font-bold text-emerald-400">{formatCurrency(summary.income)}</p>
        </div>
        <div className="glass-card p-4">
          <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center mb-3"><TrendingDown size={16} className="text-red-400" /></div>
          <p className="text-xs text-[#5a5a7a] mb-1">Despesas</p>
          <p className="text-xl font-bold text-red-400">{formatCurrency(summary.expenses)}</p>
        </div>
        <div className="glass-card p-4">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-3"><DollarSign size={16} className="text-indigo-400" /></div>
          <p className="text-xs text-[#5a5a7a] mb-1">Saldo</p>
          <p className={`text-xl font-bold ${summary.balance >= 0 ? 'text-white' : 'text-red-400'}`}>{formatCurrency(summary.balance)}</p>
        </div>
        <div className="glass-card p-4">
          <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center mb-3"><BarChart3 size={16} className="text-purple-400" /></div>
          <p className="text-xs text-[#5a5a7a] mb-1">Taxa de poupança</p>
          <p className="text-xl font-bold text-purple-400">
            {summary.income > 0 ? `${Math.max(0, Math.round(((summary.income - summary.expenses) / summary.income) * 100))}%` : '—'}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-4">
        <MonthlyBarChart data={chartData} />
        <CategoryPieChart data={categoryData} />
      </div>

      {/* Category table */}
      {categoryData.length > 0 && (
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Detalhamento por categoria</h3>
          <div className="space-y-3">
            {categoryData.map((item, i) => {
              const pct = summary.expenses > 0 ? Math.round((item.value / summary.expenses) * 100) : 0
              return (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm bg-[#161628] flex-shrink-0">{item.icon}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between mb-1">
                      <span className="text-sm text-[#b0b0c8]">{item.name}</span>
                      <span className="text-sm font-semibold text-white">{formatCurrency(item.value)}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#1e1e35] overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: item.color }} />
                    </div>
                  </div>
                  <span className="text-xs text-[#5a5a7a] w-10 text-right flex-shrink-0">{pct}%</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Insights */}
      <div className="glass-card p-5">
        <h3 className="text-sm font-semibold text-white mb-4">💡 Insights do mês</h3>
        <div className="space-y-3">
          {summary.balance >= 0 ? (
            <p className="text-sm text-[#b0b0c8]">✅ Você está no positivo! Sobrou <span className="text-emerald-400 font-semibold">{formatCurrency(summary.balance)}</span> este mês.</p>
          ) : (
            <p className="text-sm text-[#b0b0c8]">⚠️ Você gastou <span className="text-red-400 font-semibold">{formatCurrency(Math.abs(summary.balance))}</span> a mais do que recebeu.</p>
          )}
          {categoryData[0] && (
            <p className="text-sm text-[#b0b0c8]">📊 Sua maior despesa foi em <span className="text-white font-medium">{categoryData[0].name}</span>: {formatCurrency(categoryData[0].value)}</p>
          )}
          {summary.income > 0 && (
            <p className="text-sm text-[#b0b0c8]">💰 Você gastou <span className="text-white font-medium">{Math.round((summary.expenses / summary.income) * 100)}%</span> do que recebeu.</p>
          )}
        </div>
      </div>
    </div>
  )
}
