'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, decimalToCents } from '@/utils/currency'
import { EmptyState } from '@/components/shared/empty-state'
import { Repeat2, Plus, X, Loader2, Pencil, Trash2, AlertCircle, Clock, CheckCircle } from 'lucide-react'
import type { RecurringTransaction, Account, Category } from '@/types'

const frequencyLabels = { daily: 'Diária', weekly: 'Semanal', monthly: 'Mensal', yearly: 'Anual' }

interface RecurringClientProps {
  recurring: RecurringTransaction[]
  accounts: Account[]
  categories: Category[]
  householdId: string
  userId: string
}

export default function RecurringClient({ recurring: initial, accounts, categories, householdId, userId }: RecurringClientProps) {
  const [recurring, setRecurring] = useState(initial)
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ name: '', type: 'expense', amount: '', frequency: 'monthly', due_day: '', start_date: new Date().toISOString().split('T')[0], end_date: '', category_id: '', account_id: '', notes: '' })
  const supabase = createClient()

  const openCreate = () => {
    setForm({ name: '', type: 'expense', amount: '', frequency: 'monthly', due_day: '', start_date: new Date().toISOString().split('T')[0], end_date: '', category_id: '', account_id: '', notes: '' })
    setEditingId(null)
    setShowModal(true)
  }

  const openEdit = (r: RecurringTransaction) => {
    setForm({ name: r.name, type: r.type, amount: (r.amount / 100).toString(), frequency: r.frequency, due_day: r.due_day?.toString() || '', start_date: r.start_date, end_date: r.end_date || '', category_id: r.category_id || '', account_id: r.account_id || '', notes: r.notes || '' })
    setEditingId(r.id)
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.name || !form.amount) return
    setLoading(true)
    const payload = {
      household_id: householdId,
      created_by: userId,
      name: form.name,
      type: form.type as any,
      amount: decimalToCents(parseFloat(form.amount.replace(',', '.')) || 0),
      frequency: form.frequency as any,
      due_day: form.due_day ? parseInt(form.due_day) : null,
      start_date: form.start_date,
      end_date: form.end_date || null,
      category_id: form.category_id || null,
      account_id: form.account_id || null,
      notes: form.notes || null,
    }
    if (editingId) {
      const { data } = await supabase.from('recurring_transactions').update(payload).eq('id', editingId).select('*, category:categories(*), account:accounts(*)').single()
      if (data) setRecurring(prev => prev.map(r => r.id === editingId ? data as any : r))
    } else {
      const { data } = await supabase.from('recurring_transactions').insert(payload).select('*, category:categories(*), account:accounts(*)').single()
      if (data) setRecurring(prev => [data as any, ...prev])
    }
    setShowModal(false)
    setLoading(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Desativar esta recorrente?')) return
    await supabase.from('recurring_transactions').update({ is_active: false }).eq('id', id)
    setRecurring(prev => prev.filter(r => r.id !== id))
  }

  const getUrgencyConfig = (days?: number) => {
    if (days === undefined) return { color: 'text-[#5a5a7a]', dot: 'bg-[#3a3a5c]', label: '' }
    if (days < 0) return { color: 'text-[#5a5a7a]', dot: 'bg-[#3a3a5c]', label: 'Passou' }
    if (days === 0) return { color: 'text-red-400', dot: 'bg-red-500', label: 'Hoje!' }
    if (days === 1) return { color: 'text-orange-400', dot: 'bg-orange-500', label: 'Amanhã' }
    if (days <= 3) return { color: 'text-orange-400', dot: 'bg-orange-400', label: `${days} dias` }
    if (days <= 7) return { color: 'text-yellow-400', dot: 'bg-yellow-400', label: `${days} dias` }
    return { color: 'text-[#5a5a7a]', dot: 'bg-[#3a3a5c]', label: `${days} dias` }
  }

  const upcoming = recurring.filter(r => r.days_until_due !== undefined && r.days_until_due! <= 7 && r.days_until_due! >= 0)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Contas recorrentes</h2>
          <p className="text-xs text-[#5a5a7a] mt-0.5">{recurring.length} ativa(s)</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white hover:opacity-90 transition-opacity" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
          <Plus size={16} /> Nova recorrente
        </button>
      </div>

      {/* Upcoming alert */}
      {upcoming.length > 0 && (
        <div className="glass-card p-4 border-orange-500/20">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle size={16} className="text-orange-400" />
            <p className="text-sm font-semibold text-orange-400">Próximos vencimentos</p>
          </div>
          <div className="space-y-2">
            {upcoming.map(r => {
              const cfg = getUrgencyConfig(r.days_until_due)
              return (
                <div key={r.id} className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                    <span className="text-sm text-white">{r.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-white">{formatCurrency(r.amount)}</span>
                    <span className={`text-xs font-medium ${cfg.color}`}>{cfg.label}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {recurring.length === 0 ? (
        <EmptyState icon={Repeat2} title="Nenhuma recorrente cadastrada" description="Cadastre aluguel, internet, energia e outras despesas fixas" action={<button onClick={openCreate} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">Cadastrar</button>} />
      ) : (
        <div className="space-y-2">
          {recurring.map(r => {
            const cfg = getUrgencyConfig(r.days_until_due)
            return (
              <div key={r.id} className="glass-card p-4 flex items-center gap-4 hover:border-[rgba(255,255,255,0.1)] transition-all group">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${r.type === 'income' ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}>
                  {r.category?.icon || '🔄'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white">{r.name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-[#5a5a7a]">{frequencyLabels[r.frequency]}</span>
                    {r.due_day && <span className="text-xs text-[#5a5a7a]">• Dia {r.due_day}</span>}
                    {r.category && <span className="text-xs text-[#5a5a7a]">• {r.category.name}</span>}
                    {r.days_until_due !== undefined && r.days_until_due <= 7 && (
                      <span className={`text-xs font-medium ${cfg.color}`}>• {cfg.label}</span>
                    )}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className={`text-base font-bold ${r.type === 'income' ? 'text-emerald-400' : 'text-red-400'}`}>{formatCurrency(r.amount)}</p>
                  {r.days_until_due !== undefined && (
                    <div className={`w-2 h-2 rounded-full ml-auto mt-1 ${cfg.dot}`} />
                  )}
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(r)} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10 transition-all"><Pencil size={14} /></button>
                  <button onClick={() => handleDelete(r.id)} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-red-400 hover:bg-red-500/10 transition-all"><Trash2 size={14} /></button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative w-full max-w-md glass-card p-6 rounded-2xl animate-fade-in max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">{editingId ? 'Editar' : 'Nova'} Recorrente</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              {/* Type */}
              <div className="flex gap-2 glass-card p-1">
                {(['expense', 'income'] as const).map(t => (
                  <button key={t} type="button" onClick={() => setForm(f => ({ ...f, type: t }))} className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${form.type === t ? (t === 'income' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white') : 'text-[#8080a0] hover:text-white'}`}>
                    {t === 'income' ? '📈 Receita' : '📉 Despesa'}
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Nome</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ex: Aluguel, Internet..." className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Valor (R$)</label>
                  <input value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0,00" inputMode="decimal" className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Frequência</label>
                  <select value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))} className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm">
                    {Object.entries(frequencyLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Dia vencimento</label>
                  <input value={form.due_day} onChange={e => setForm(f => ({ ...f, due_day: e.target.value }))} type="number" min={1} max={31} placeholder="Ex: 10" className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Categoria</label>
                  <select value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))} className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm">
                    <option value="">Nenhuma</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Data início</label>
                  <input value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} type="date" className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm [color-scheme:dark]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Data fim <span className="text-[#5a5a7a]">(opc.)</span></label>
                  <input value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} type="date" className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm [color-scheme:dark]" />
                </div>
              </div>
              <button onClick={handleSave} disabled={loading} className="w-full py-3 rounded-xl font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-70 hover:opacity-90 transition-opacity" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
                {loading && <Loader2 className="animate-spin" size={18} />}
                {loading ? 'Salvando...' : editingId ? 'Salvar' : 'Criar recorrente'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
