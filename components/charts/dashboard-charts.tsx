'use client'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts'
import { formatCurrency } from '@/utils/currency'

interface MonthlyChartProps {
  data: { month: string; income: number; expenses: number }[]
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-card p-3 text-sm border border-[rgba(255,255,255,0.1)]">
        <p className="text-[#b0b0c8] font-medium mb-2">{label}</p>
        {payload.map((p: any) => (
          <p key={p.name} style={{ color: p.color }} className="flex justify-between gap-4">
            <span>{p.name === 'income' ? 'Receitas' : 'Despesas'}:</span>
            <span className="font-semibold">{formatCurrency(p.value)}</span>
          </p>
        ))}
      </div>
    )
  }
  return null
}

export function MonthlyBarChart({ data }: MonthlyChartProps) {
  return (
    <div className="glass-card p-6">
      <h3 className="text-sm font-semibold text-white mb-1">Receitas vs Despesas</h3>
      <p className="text-xs text-[#5a5a7a] mb-6">Últimos 6 meses</p>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} barGap={4} barCategoryGap="30%">
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: '#5a5a7a', fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: '#5a5a7a', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `R$${(v/100).toFixed(0)}`} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
          <Bar dataKey="income" fill="#4ade80" radius={[6, 6, 0, 0]} name="income" />
          <Bar dataKey="expenses" fill="#f87171" radius={[6, 6, 0, 0]} name="expenses" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

interface CategoryChartProps {
  data: { name: string; value: number; color: string; icon: string }[]
}

const RADIAN = Math.PI / 180
const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
  if (percent < 0.05) return null
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + radius * Math.cos(-midAngle * RADIAN)
  const y = cy + radius * Math.sin(-midAngle * RADIAN)
  return <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={600}>{`${(percent * 100).toFixed(0)}%`}</text>
}

export function CategoryPieChart({ data }: CategoryChartProps) {
  const top5 = data.slice(0, 7)

  return (
    <div className="glass-card p-6">
      <h3 className="text-sm font-semibold text-white mb-1">Despesas por Categoria</h3>
      <p className="text-xs text-[#5a5a7a] mb-4">Mês atual</p>
      {top5.length === 0 ? (
        <div className="flex items-center justify-center h-48 text-[#5a5a7a] text-sm">Nenhuma despesa registrada</div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <ResponsiveContainer width={180} height={180}>
            <PieChart>
              <Pie data={top5} cx="50%" cy="50%" innerRadius={45} outerRadius={80} dataKey="value" labelLine={false} label={renderCustomLabel}>
                {top5.map((entry, index) => (
                  <Cell key={index} fill={entry.color} stroke="transparent" />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="flex-1 space-y-2 w-full">
            {top5.map((item, i) => (
              <div key={i} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: item.color }} />
                  <span className="text-xs text-[#b0b0c8] truncate">{item.icon} {item.name}</span>
                </div>
                <span className="text-xs font-semibold text-white flex-shrink-0">{formatCurrency(item.value)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
