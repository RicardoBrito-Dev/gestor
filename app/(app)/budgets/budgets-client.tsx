'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, decimalToCents } from '@/utils/currency'
import { getMonthName } from '@/utils/date'
import { EmptyState } from '@/components/shared/empty-state'
import { PieChart, Plus, X, Loader2, Pencil, AlertCircle } from 'lucide-react'
import type { Budget, Category } from '@/types'

interface BudgetsClientProps {
  budget: Budget | null
  categories: Category[]
  householdId: string
  currentMonth: number
  currentYear: number
}

interface BudgetLine {
  category_id: string
  limit_amount: string
}

export default function BudgetsClient({ budget: initial, categories, householdId, currentMonth, currentYear }: BudgetsClientProps) {
  const [budget, setBudget] = useState(initial)
  const [showModal, setShowModal] = useState(false)
  const [loading, setLoading] = useState(false)
  const [lines, setLines] = useState<BudgetLine[]>(
    initial?.budget_categories?.map((bc: any) => ({
      category_id: bc.category_id,
      limit_amount: (bc.limit_amount / 100).toFixed(2).replace('.', ','),
    })) || [{ category_id: '', limit_amount: '' }]
  )
  const supabase = createClient()

  const addLine = () => setLines(l => [...l, { category_id: '', limit_amount: '' }])
  const removeLine = (i: number) => setLines(l => l.filter((_, idx) => idx !== i))
  const updateLine = (i: number, field: keyof BudgetLine, value: string) =>
    setLines(l => l.map((line, idx) => idx === i ? { ...line, [field]: value } : line))

  const handleSave = async () => {
    const validLines = lines.filter(l => l.category_id && l.limit_amount)
    if (validLines.length === 0) return
    setLoading(true)

    // Upsert budget
    const { data: budgetRecord, error: budgetError } = await supabase
      .from('budgets')
      .upsert({ household_id: householdId, month: currentMonth, year: currentYear }, { onConflict: 'household_id,month,year' })
      .select('id')
      .single()

    if (budgetError || !budgetRecord) { setLoading(false); return }

    // Delete old budget_categories
    await supabase.from('budget_categories').delete().eq('budget_id', budgetRecord.id)

    // Insert new ones
    await supabase.from('budget_categories').insert(
      validLines.map(l => ({
        budget_id: budgetRecord.id,
        household_id: householdId,
        category_id: l.category_id,
        limit_amount: decimalToCents(parseFloat(l.limit_amount.replace(',', '.')) || 0),
      }))
    )

    // Reload
    const { data: updatedBudget } = await supabase
      .from('budgets')
      .select('*, budget_categories(*, category:categories(*))')
      .eq('id', budgetRecord.id)
      .single()

    if (updatedBudget) {
      // Calc spent per category
      const start = `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`
      const lastDay = new Date(currentYear, currentMonth, 0).getDate()
      const end = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${lastDay}`

      const { data: txs } = await supabase
        .from('transactions')
        .select('amount, category_id')
        .eq('type', 'expense')
        .eq('is_paid', true)
        .gte('date', start)
        .lte('date', end)

      const spentMap: Record<string, number> = {}
      ;(txs || []).forEach((t: any) => { if (t.category_id) spentMap[t.category_id] = (spentMap[t.category_id] || 0) + t.amount })

      const enriched = {
        ...updatedBudget,
        budget_categories: updatedBudget.budget_categories.map((bc: any) => ({
          ...bc,
          spent_amount: spentMap[bc.category_id] || 0,
          percentage: bc.limit_amount > 0 ? Math.round(((spentMap[bc.category_id] || 0) / bc.limit_amount) * 100) : 0,
        })),
      }
      setBudget(enriched as any)
    }

    setShowModal(false)
    setLoading(false)
  }

  const openEdit = () => {
    setLines(
      budget?.budget_categories?.map((bc: any) => ({
        category_id: bc.category_id,
        limit_amount: (bc.limit_amount / 100).toFixed(2).replace('.', ','),
      })) || [{ category_id: '', limit_amount: '' }]
    )
    setShowModal(true)
  }

  const totalLimit = budget?.budget_categories?.reduce((s: number, bc: any) => s + bc.limit_amount, 0) || 0
  const totalSpent = budget?.budget_categories?.reduce((s: number, bc: any) => s + (bc.spent_amount || 0), 0) || 0
  const totalPct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">
            Orçamento — {getMonthName(currentMonth)} {currentYear}
          </h2>
          <p className="text-xs text-[#5a5a7a] mt-0.5 capitalize">
            {budget ? `${budget.budget_categories?.length || 0} categorias configuradas` : 'Nenhum orçamento definido'}
          </p>
        </div>
        <button
          onClick={openEdit}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white hover:opacity-90 transition-opacity"
          style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}
        >
          {budget ? <><Pencil size={16} /> Editar</> : <><Plus size={16} /> Criar orçamento</>}
        </button>
      </div>

      {!budget || !budget.budget_categories?.length ? (
        <EmptyState
          icon={PieChart}
          title="Nenhum orçamento definido"
          description="Defina limites por categoria para controlar seus gastos mensais"
          action={<button onClick={openEdit} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">Criar orçamento</button>}
        />
      ) : (
        <div className="space-y-4">
          {/* Total summary */}
          <div className="glass-card p-5">
            <div className="flex justify-between items-end mb-3">
              <div>
                <p className="text-xs text-[#5a5a7a] mb-0.5">Total do orçamento</p>
                <p className="text-2xl font-bold text-white">{formatCurrency(totalLimit)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#5a5a7a] mb-0.5">Gasto até agora</p>
                <p className={`text-xl font-bold ${totalPct > 100 ? 'text-red-400' : 'text-white'}`}>{formatCurrency(totalSpent)}</p>
              </div>
            </div>
            <div className="h-3 rounded-full bg-[#1e1e35] overflow-hidden mb-1">
              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(totalPct, 100)}%`, background: totalPct > 100 ? '#ef4444' : totalPct > 80 ? '#f59e0b' : 'linear-gradient(90deg, #4f46e5, #7c3aed)' }} />
            </div>
            <p className={`text-xs font-semibold ${totalPct > 100 ? 'text-red-400' : totalPct > 80 ? 'text-yellow-400' : 'text-indigo-400'}`}>
              {totalPct}% utilizado {totalPct > 100 ? `— Excedeu em ${formatCurrency(totalSpent - totalLimit)}` : ''}
            </p>
          </div>

          {/* Category breakdown */}
          <div className="space-y-3">
            {(budget.budget_categories as any[]).map((bc: any) => {
              const spent = bc.spent_amount || 0
              const limit = bc.limit_amount
              const pct = bc.percentage || 0
              const isOver = pct > 100
              const isWarning = pct > 80 && !isOver

              return (
                <div key={bc.id} className="glass-card p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{bc.category?.icon || '📦'}</span>
                      <span className="text-sm font-medium text-white">{bc.category?.name || 'Categoria'}</span>
                      {isOver && <span className="text-xs font-medium text-red-400 bg-red-500/10 px-2 py-0.5 rounded-full">Excedido</span>}
                      {isWarning && <span className="text-xs font-medium text-yellow-400 bg-yellow-500/10 px-2 py-0.5 rounded-full">Atenção</span>}
                    </div>
                    <span className={`text-sm font-bold ${isOver ? 'text-red-400' : 'text-white'}`}>{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#1e1e35] overflow-hidden mb-2">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(pct, 100)}%`, background: isOver ? '#ef4444' : isWarning ? '#f59e0b' : (bc.category?.color || '#6366f1') }} />
                  </div>
                  <div className="flex justify-between text-xs text-[#5a5a7a]">
                    <span className={isOver ? 'text-red-400 font-medium' : ''}>{formatCurrency(spent)} gastos</span>
                    <span>Limite: {formatCurrency(limit)}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative w-full max-w-lg glass-card p-6 rounded-2xl animate-fade-in max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">Configurar orçamento</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10"><X size={18} /></button>
            </div>

            <p className="text-xs text-[#5a5a7a] mb-4">Defina o limite de gastos para cada categoria em {getMonthName(currentMonth)}</p>

            <div className="space-y-3 mb-4">
              {lines.map((line, i) => (
                <div key={i} className="flex gap-2 items-end">
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-[#b0b0c8] mb-1">Categoria</label>
                    <select value={line.category_id} onChange={e => updateLine(i, 'category_id', e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm">
                      <option value="">Selecione</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                    </select>
                  </div>
                  <div className="w-36">
                    <label className="block text-xs font-medium text-[#b0b0c8] mb-1">Limite (R$)</label>
                    <input value={line.limit_amount} onChange={e => updateLine(i, 'limit_amount', e.target.value)} placeholder="0,00" inputMode="decimal" className="w-full px-3 py-2.5 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
                  </div>
                  <button onClick={() => removeLine(i)} disabled={lines.length === 1} className="w-9 h-9 rounded-xl flex items-center justify-center text-[#5a5a7a] hover:text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-30"><X size={16} /></button>
                </div>
              ))}
            </div>

            <button onClick={addLine} className="w-full py-2.5 rounded-xl text-sm text-indigo-400 border border-dashed border-indigo-500/30 hover:border-indigo-500 hover:bg-indigo-500/5 transition-all flex items-center justify-center gap-2 mb-4">
              <Plus size={14} /> Adicionar categoria
            </button>

            <button onClick={handleSave} disabled={loading} className="w-full py-3 rounded-xl font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-70 hover:opacity-90 transition-opacity" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
              {loading && <Loader2 className="animate-spin" size={18} />}
              {loading ? 'Salvando...' : 'Salvar orçamento'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
