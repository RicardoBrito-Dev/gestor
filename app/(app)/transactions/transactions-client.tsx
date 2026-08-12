'use client'

import { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createClient } from '@/lib/supabase/client'
import { transactionSchema } from '@/schemas/transaction'
import type { TransactionFormData } from '@/schemas/transaction'
import type { Transaction, Account, Category } from '@/types'
import { formatCurrency, parseCurrency, decimalToCents } from '@/utils/currency'
import { formatDate } from '@/utils/date'
import { EmptyState } from '@/components/shared/empty-state'
import {
  Plus, Search, Filter, Trash2, Pencil, X, Loader2,
  TrendingUp, TrendingDown, ArrowLeftRight, CheckCircle2, Clock
} from 'lucide-react'

interface TransactionsClientProps {
  initialTransactions: Transaction[]
  accounts: Account[]
  categories: Category[]
  householdId: string
  userId: string
}

type FilterType = 'all' | 'income' | 'expense'

export default function TransactionsClient({
  initialTransactions, accounts, categories, householdId, userId
}: TransactionsClientProps) {
  const [transactions, setTransactions] = useState(initialTransactions)
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState<FilterType>('all')
  const [loading, setLoading] = useState(false)
  const [amountInput, setAmountInput] = useState('')
  const supabase = createClient()

  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm<TransactionFormData>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: 'expense',
      date: new Date().toISOString().split('T')[0],
      is_paid: true,
    },
  })

  const transactionType = watch('type')

  const filtered = transactions.filter(t => {
    if (filterType !== 'all' && t.type !== filterType) return false
    if (search && !t.description.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const openCreate = (type?: 'income' | 'expense') => {
    reset({ type: type || 'expense', date: new Date().toISOString().split('T')[0], is_paid: true })
    setAmountInput('')
    setEditingId(null)
    setShowModal(true)
  }

  const openEdit = (tx: Transaction) => {
    reset({
      description: tx.description,
      amount: tx.amount / 100,
      type: tx.type as any,
      category_id: tx.category_id || undefined,
      account_id: tx.account_id || undefined,
      date: tx.date,
      notes: tx.notes || undefined,
      is_paid: tx.is_paid,
    })
    setAmountInput((tx.amount / 100).toFixed(2).replace('.', ','))
    setEditingId(tx.id)
    setShowModal(true)
  }

  const onSubmit = async (data: TransactionFormData) => {
    const amountCents = decimalToCents(data.amount)
    const payload = {
      household_id: householdId,
      created_by: userId,
      type: data.type,
      amount: amountCents,
      description: data.description,
      date: data.date,
      is_paid: data.is_paid,
      notes: data.notes || null,
      account_id: data.account_id || null,
      category_id: data.category_id || null,
      is_recurring: false,
    }

    if (editingId) {
      const { data: updated, error } = await supabase
        .from('transactions')
        .update(payload)
        .eq('id', editingId)
        .select('*, category:categories(*), account:accounts(*), creator:profiles!created_by(*)')
        .single()
      if (error) { alert(error.message); return }
      setTransactions(prev => prev.map(t => t.id === editingId ? updated as Transaction : t))
    } else {
      const { data: created, error } = await supabase
        .from('transactions')
        .insert(payload)
        .select('*, category:categories(*), account:accounts(*), creator:profiles!created_by(*)')
        .single()
      if (error) { alert(error.message); return }
      setTransactions(prev => [created as Transaction, ...prev])
    }

    setShowModal(false)
    reset()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir esta transação?')) return
    const { error } = await supabase.from('transactions').delete().eq('id', id)
    if (error) { alert(error.message); return }
    setTransactions(prev => prev.filter(t => t.id !== id))
  }

  const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)

  return (
    <div className="space-y-8 max-w-5xl mx-auto w-full animate-fade-in">
      {/* Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
            <TrendingUp size={18} className="text-emerald-400" />
          </div>
          <div>
            <p className="text-xs text-[#5a5a7a]">Receitas</p>
            <p className="text-lg font-bold text-emerald-400">{formatCurrency(income)}</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center flex-shrink-0">
            <TrendingDown size={18} className="text-red-400" />
          </div>
          <div>
            <p className="text-xs text-[#5a5a7a]">Despesas</p>
            <p className="text-lg font-bold text-red-400">{formatCurrency(expenses)}</p>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5a5a7a]" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar transações..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm transition-all"
          />
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1 glass-card p-1">
          {(['all', 'income', 'expense'] as FilterType[]).map(f => (
            <button
              key={f}
              onClick={() => setFilterType(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filterType === f ? 'bg-indigo-600 text-white shadow-md' : 'text-[#8080a0] hover:text-white'}`}
            >
              {f === 'all' ? 'Todas' : f === 'income' ? 'Receitas' : 'Despesas'}
            </button>
          ))}
        </div>

        {/* Add buttons */}
        <div className="hidden sm:flex gap-2">
          <button onClick={() => openCreate('income')} className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all">
            <Plus size={16} /> Receita
          </button>
          <button onClick={() => openCreate('expense')} className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-lg shadow-indigo-500/25 border border-indigo-500/50">
            <Plus size={16} /> Despesa
          </button>
        </div>
      </div>

      {/* Transaction list */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="Nenhuma transação encontrada"
          description={search ? `Nenhum resultado para "${search}"` : 'Adicione sua primeira transação clicando nos botões acima'}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map(tx => (
            <div key={tx.id} className="glass-card p-4 flex items-center gap-4 hover:border-[rgba(255,255,255,0.1)] transition-all group">
              {/* Category icon */}
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-base ${tx.type === 'income' ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}>
                {tx.category?.icon || (tx.type === 'income' ? '💰' : '💸')}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{tx.description}</p>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  <span className="text-xs text-[#5a5a7a]">{formatDate(tx.date)}</span>
                  {tx.category && (
                    <span className="text-xs text-[#5a5a7a]">• {tx.category.name}</span>
                  )}
                  {tx.account && (
                    <span className="text-xs text-[#5a5a7a]">• {tx.account.name}</span>
                  )}
                  {!tx.is_paid && (
                    <span className="text-xs text-orange-400 flex items-center gap-1"><Clock size={10} /> Pendente</span>
                  )}
                </div>
              </div>

              {/* Amount */}
              <div className="text-right flex-shrink-0">
                <p className={`text-base font-bold ${tx.type === 'income' ? 'text-emerald-400' : 'text-red-400'}`}>
                  {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                </p>
                {tx.creator && (
                  <p className="text-xs text-[#5a5a7a] mt-0.5">{tx.creator.full_name?.split(' ')[0]}</p>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                <button onClick={() => openEdit(tx)} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10 transition-all">
                  <Pencil size={14} />
                </button>
                <button onClick={() => handleDelete(tx.id)} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-red-400 hover:bg-red-500/10 transition-all">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* FAB Mobile */}
      <button
        onClick={() => openCreate()}
        className="fixed bottom-20 right-4 md:hidden w-14 h-14 rounded-full flex items-center justify-center text-white shadow-xl shadow-indigo-500/30 z-40 bg-gradient-to-r from-indigo-600 to-violet-600"
      >
        <Plus size={24} />
      </button>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative w-full max-w-md glass-card p-6 rounded-2xl animate-fade-in">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">{editingId ? 'Editar' : 'Nova'} Transação</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10 transition-all">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Type toggle */}
              <div className="flex gap-2 glass-card p-1">
                {(['expense', 'income'] as const).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setValue('type', t)}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${transactionType === t ? (t === 'income' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white') : 'text-[#8080a0] hover:text-white'}`}
                  >
                    {t === 'income' ? '📈 Receita' : '📉 Despesa'}
                  </button>
                ))}
              </div>

              {/* Amount */}
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Valor</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5a5a7a] text-sm">R$</span>
                  <input
                    value={amountInput}
                    onChange={e => {
                      const raw = e.target.value.replace(/[^\d,]/g, '')
                      setAmountInput(raw)
                      const num = parseFloat(raw.replace(',', '.'))
                      if (!isNaN(num)) setValue('amount', num)
                    }}
                    placeholder="0,00"
                    inputMode="decimal"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-xl font-bold"
                  />
                </div>
                {errors.amount && <p className="mt-1 text-xs text-red-400">{errors.amount.message}</p>}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Descrição</label>
                <input {...register('description')} placeholder="Ex: Supermercado, Almoço..." className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
                {errors.description && <p className="mt-1 text-xs text-red-400">{errors.description.message}</p>}
              </div>

              {/* Category & Account row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Categoria</label>
                  <select {...register('category_id')} className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm">
                    <option value="">Sem categoria</option>
                    {categories.filter(c => c.type === transactionType || c.type === 'both').map(c => (
                      <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Conta</label>
                  <select {...register('account_id')} className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm">
                    <option value="">Nenhuma</option>
                    {accounts.map(a => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Date */}
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Data</label>
                <input {...register('date')} type="date" className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm [color-scheme:dark]" />
                {errors.date && <p className="mt-1 text-xs text-red-400">{errors.date.message}</p>}
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Observação <span className="text-[#5a5a7a]">(opcional)</span></label>
                <textarea {...register('notes')} placeholder="Alguma nota..." rows={2} className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm resize-none" />
              </div>

              {/* Paid toggle */}
              <label className="flex items-center gap-3 cursor-pointer">
                <div className="relative">
                  <input {...register('is_paid')} type="checkbox" className="sr-only peer" />
                  <div className="w-10 h-6 bg-[#3a3a5c] rounded-full peer-checked:bg-indigo-600 transition-colors" />
                  <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-4" />
                </div>
                <span className="text-sm text-[#b0b0c8]">Já foi pago/recebido</span>
              </label>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 rounded-xl font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-70 transition-all bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-lg shadow-indigo-500/25"
              >
                {isSubmitting && <Loader2 className="animate-spin" size={18} />}
                {isSubmitting ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Adicionar transação'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
