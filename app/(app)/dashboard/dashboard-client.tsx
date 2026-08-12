'use client'

import Link from 'next/link'
import { formatCurrency } from '@/utils/currency'
import { formatDate, getDaysUntil } from '@/utils/date'
import { StatCard } from '@/components/dashboard/stat-card'
import { MonthlyBarChart, CategoryPieChart } from '@/components/charts/dashboard-charts'
import {
  TrendingUp, TrendingDown, Wallet, CreditCard,
  AlertCircle, Clock, Target, ArrowRight, Plus
} from 'lucide-react'
import type { Account, RecurringTransaction, Goal, CreditCard as CreditCardType } from '@/types'

interface DashboardClientProps {
  summary: {
    income: number
    expenses: number
    balance: number
    predicted_balance: number
  }
  categoryData: { name: string; value: number; color: string; icon: string }[]
  chartData: { month: string; income: number; expenses: number }[]
  accounts: (Account & { current_balance?: number })[]
  totalBalance: number
  upcomingBills: RecurringTransaction[]
  goals: Goal[]
  cards: (CreditCardType & { used_amount?: number; available_amount?: number })[]
}

export default function DashboardClient({
  summary, categoryData, chartData, accounts,
  totalBalance, upcomingBills, goals, cards,
}: DashboardClientProps) {
  const today = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="space-y-8 max-w-6xl mx-auto w-full animate-fade-in">
      {/* Date indicator */}
      <p className="text-xs text-[#5a5a7a] capitalize">{today}</p>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Saldo Total"
          value={totalBalance}
          type="balance"
          icon={Wallet}
          subtitle="Todas as contas"
        />
        <StatCard
          title="Entradas"
          value={summary.income}
          type="income"
          icon={TrendingUp}
          subtitle="Este mês"
        />
        <StatCard
          title="Despesas"
          value={summary.expenses}
          type="expense"
          icon={TrendingDown}
          subtitle="Este mês"
        />
        <StatCard
          title="Saldo Previsto"
          value={summary.predicted_balance}
          type={summary.predicted_balance >= 0 ? 'income' : 'expense'}
          subtitle="Receitas - Despesas"
        />
      </div>

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-4">
        <MonthlyBarChart data={chartData} />
        <CategoryPieChart data={categoryData} />
      </div>

      {/* Bottom Section */}
      <div className="grid md:grid-cols-3 gap-4">
        {/* Accounts */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Contas</h3>
            <Link href="/accounts" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
              Ver todas <ArrowRight size={12} />
            </Link>
          </div>
          {accounts.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-xs text-[#5a5a7a]">Nenhuma conta</p>
              <Link href="/accounts" className="mt-2 text-xs text-indigo-400 inline-flex items-center gap-1"><Plus size={12} /> Adicionar</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {accounts.slice(0, 4).map(account => (
                <div key={account.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: account.color }} />
                    <span className="text-sm text-[#b0b0c8] truncate max-w-[120px]">{account.name}</span>
                  </div>
                  <span className={`text-sm font-semibold ${(account.current_balance || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {formatCurrency(account.current_balance || 0)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Bills */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Próximas Contas</h3>
            <Link href="/recurring" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
              Ver todas <ArrowRight size={12} />
            </Link>
          </div>
          {upcomingBills.length === 0 ? (
            <div className="text-center py-4 text-xs text-[#5a5a7a]">
              <Clock size={24} className="mx-auto mb-2 opacity-30" />
              Nenhum vencimento próximo
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingBills.slice(0, 4).map(bill => {
                const days = bill.days_until_due || 0
                const urgencyColor = days === 0 ? 'text-red-400' : days <= 2 ? 'text-orange-400' : 'text-yellow-400'
                const dot = days === 0 ? 'bg-red-500' : days <= 2 ? 'bg-orange-500' : 'bg-yellow-500'
                return (
                  <div key={bill.id} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${dot}`} />
                      <span className="text-sm text-[#b0b0c8] truncate">{bill.name}</span>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-semibold text-white">{formatCurrency(bill.amount)}</p>
                      <p className={`text-xs ${urgencyColor}`}>
                        {days === 0 ? 'Hoje' : days === 1 ? 'Amanhã' : `${days} dias`}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Goals */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Metas</h3>
            <Link href="/goals" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
              Ver todas <ArrowRight size={12} />
            </Link>
          </div>
          {goals.length === 0 ? (
            <div className="text-center py-4">
              <Target size={24} className="mx-auto mb-2 text-[#3a3a5c]" />
              <p className="text-xs text-[#5a5a7a]">Nenhuma meta criada</p>
              <Link href="/goals" className="mt-2 text-xs text-indigo-400 inline-flex items-center gap-1"><Plus size={12} /> Criar meta</Link>
            </div>
          ) : (
            <div className="space-y-4">
              {goals.map(goal => (
                <div key={goal.id}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm text-[#b0b0c8] flex items-center gap-1.5">
                      <span>{goal.icon}</span>
                      <span className="truncate max-w-[100px]">{goal.name}</span>
                    </span>
                    <span className="text-xs font-semibold text-white">{goal.progress_percentage}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#1e1e35] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-indigo-500 to-violet-500"
                    />
                  </div>
                  <p className="text-xs text-[#5a5a7a] mt-1">
                    {formatCurrency(goal.current_amount)} / {formatCurrency(goal.target_amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Cards summary */}
      {cards.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">Cartões de Crédito</h3>
            <Link href="/cards" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
              Ver todos <ArrowRight size={12} />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {cards.slice(0, 3).map(card => {
              const usedPct = card.limit_amount > 0 ? Math.min(((card.used_amount || 0) / card.limit_amount) * 100, 100) : 0
              return (
                <div key={card.id} className="glass-card p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-xs text-[#5a5a7a]">{card.bank || 'Cartão'}</p>
                      <p className="text-sm font-semibold text-white">{card.name}</p>
                    </div>
                    <CreditCard size={20} style={{ color: card.color }} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#5a5a7a]">Utilizado</span>
                      <span className="text-white font-medium">{formatCurrency(card.used_amount || 0)}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#1e1e35] overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${usedPct}%`, background: usedPct > 80 ? '#ef4444' : card.color }} />
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-[#5a5a7a]">Disponível</span>
                      <span className="text-emerald-400 font-medium">{formatCurrency(card.available_amount || 0)}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
