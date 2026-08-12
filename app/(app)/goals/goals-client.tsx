'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, decimalToCents } from '@/utils/currency'
import { formatDate } from '@/utils/date'
import { EmptyState } from '@/components/shared/empty-state'
import { Target, Plus, X, Loader2, Pencil, Trash2, PlusCircle } from 'lucide-react'
import type { Goal } from '@/types'

const GOAL_ICONS = ['🎯', '✈️', '🚗', '🏠', '💻', '📱', '🎓', '💍', '🏖️', '💰', '🛡️', '🎮']

interface GoalsClientProps {
  goals: Goal[]
  householdId: string
  userId: string
}

export default function GoalsClient({ goals: initial, householdId, userId }: GoalsClientProps) {
  const [goals, setGoals] = useState(initial)
  const [modal, setModal] = useState<'goal' | 'contribute' | null>(null)
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', icon: '🎯', target_amount: '', target_date: '' })
  const [contribution, setContribution] = useState({ amount: '', notes: '', date: new Date().toISOString().split('T')[0] })
  const supabase = createClient()

  const openCreate = () => {
    setForm({ name: '', description: '', icon: '🎯', target_amount: '', target_date: '' })
    setEditingId(null)
    setModal('goal')
  }

  const openEdit = (goal: Goal) => {
    setForm({ name: goal.name, description: goal.description || '', icon: goal.icon, target_amount: (goal.target_amount / 100).toString(), target_date: goal.target_date || '' })
    setEditingId(goal.id)
    setModal('goal')
  }

  const openContribute = (goalId: string) => {
    setSelectedGoalId(goalId)
    setContribution({ amount: '', notes: '', date: new Date().toISOString().split('T')[0] })
    setModal('contribute')
  }

  const enrichGoal = (goal: any): Goal => {
    const pct = goal.target_amount > 0 ? Math.min(Math.round((goal.current_amount / goal.target_amount) * 100), 100) : 0
    const remaining = Math.max(0, goal.target_amount - goal.current_amount)
    return { ...goal, progress_percentage: pct, remaining_amount: remaining }
  }

  const handleSave = async () => {
    if (!form.name || !form.target_amount) return
    setLoading(true)
    const payload = {
      household_id: householdId,
      created_by: userId,
      name: form.name,
      description: form.description || null,
      icon: form.icon,
      target_amount: decimalToCents(parseFloat(form.target_amount.replace(',', '.')) || 0),
      target_date: form.target_date || null,
    }
    if (editingId) {
      const { data } = await supabase.from('goals').update(payload).eq('id', editingId).select('*').single()
      if (data) setGoals(prev => prev.map(g => g.id === editingId ? enrichGoal({ ...g, ...data }) : g))
    } else {
      const { data } = await supabase.from('goals').insert({ ...payload, current_amount: 0 }).select('*').single()
      if (data) setGoals(prev => [enrichGoal(data), ...prev])
    }
    setModal(null)
    setLoading(false)
  }

  const handleContribute = async () => {
    if (!contribution.amount || !selectedGoalId) return
    setLoading(true)
    const amount = decimalToCents(parseFloat(contribution.amount.replace(',', '.')) || 0)
    const goal = goals.find(g => g.id === selectedGoalId)
    if (!goal) return

    await supabase.from('goal_contributions').insert({
      goal_id: selectedGoalId,
      household_id: householdId,
      user_id: userId,
      amount,
      notes: contribution.notes || null,
      date: contribution.date,
    })

    const newCurrent = goal.current_amount + amount
    await supabase.from('goals').update({ current_amount: newCurrent, is_completed: newCurrent >= goal.target_amount }).eq('id', selectedGoalId)
    setGoals(prev => prev.map(g => g.id === selectedGoalId ? enrichGoal({ ...g, current_amount: newCurrent }) : g))
    setModal(null)
    setLoading(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir esta meta?')) return
    await supabase.from('goals').delete().eq('id', id)
    setGoals(prev => prev.filter(g => g.id !== id))
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Metas financeiras</h2>
          <p className="text-xs text-[#5a5a7a] mt-0.5">{goals.filter(g => !g.is_completed).length} ativa(s)</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white hover:opacity-90 transition-opacity" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
          <Plus size={16} /> Nova meta
        </button>
      </div>

      {goals.length === 0 ? (
        <EmptyState icon={Target} title="Nenhuma meta criada" description="Crie metas financeiras para alcançar seus sonhos: viagem, carro, reserva de emergência..." action={<button onClick={openCreate} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">Criar meta</button>} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {goals.map(goal => {
            const pct = goal.progress_percentage || 0
            const isComplete = goal.is_completed || pct >= 100
            return (
              <div key={goal.id} className={`glass-card p-5 hover:border-[rgba(255,255,255,0.1)] transition-all group relative ${isComplete ? 'border-emerald-500/20' : ''}`}>
                {isComplete && (
                  <div className="absolute top-3 right-3 text-xs font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">✓ Concluída</div>
                )}
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl bg-[#161628] flex-shrink-0">{goal.icon}</div>
                  <div className="flex-1 min-w-0 pr-12">
                    <p className="font-bold text-white truncate">{goal.name}</p>
                    {goal.description && <p className="text-xs text-[#5a5a7a] mt-0.5 line-clamp-2">{goal.description}</p>}
                    {goal.target_date && <p className="text-xs text-indigo-400 mt-1">Meta: {formatDate(goal.target_date)}</p>}
                  </div>
                </div>

                {/* Progress */}
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-[#b0b0c8] font-medium">{formatCurrency(goal.current_amount)}</span>
                    <span className="text-[#5a5a7a]">{formatCurrency(goal.target_amount)}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#1e1e35] overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: isComplete ? '#22c55e' : 'linear-gradient(90deg, #4f46e5, #7c3aed)' }} />
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className={`font-semibold ${isComplete ? 'text-emerald-400' : 'text-indigo-400'}`}>{pct}%</span>
                    <span className="text-[#5a5a7a]">Faltam {formatCurrency(goal.remaining_amount || 0)}</span>
                  </div>
                </div>

                {goal.monthly_needed && !isComplete && (
                  <p className="text-xs text-[#5a5a7a] mb-4">~{formatCurrency(goal.monthly_needed)}/mês para atingir no prazo</p>
                )}

                <div className="flex gap-2">
                  {!isComplete && (
                    <button onClick={() => openContribute(goal.id)} className="flex-1 py-2 rounded-xl text-xs font-medium border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10 transition-all flex items-center justify-center gap-1">
                      <PlusCircle size={12} /> Contribuir
                    </button>
                  )}
                  <button onClick={() => openEdit(goal)} className="w-8 h-8 rounded-xl flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10 transition-all"><Pencil size={13} /></button>
                  <button onClick={() => handleDelete(goal.id)} className="w-8 h-8 rounded-xl flex items-center justify-center text-[#5a5a7a] hover:text-red-400 hover:bg-red-500/10 transition-all"><Trash2 size={13} /></button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Goal Modal */}
      {modal === 'goal' && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setModal(null)} />
          <div className="relative w-full max-w-md glass-card p-6 rounded-2xl animate-fade-in">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">{editingId ? 'Editar' : 'Nova'} Meta</h2>
              <button onClick={() => setModal(null)} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-2">Ícone</label>
                <div className="flex flex-wrap gap-2">
                  {GOAL_ICONS.map(icon => (
                    <button key={icon} onClick={() => setForm(f => ({ ...f, icon }))} className={`w-10 h-10 rounded-xl text-xl transition-all ${form.icon === icon ? 'bg-indigo-600/30 ring-2 ring-indigo-500' : 'bg-[#161628] hover:bg-[#1e1e35]'}`}>{icon}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Nome</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ex: Viagem para Europa" className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Valor objetivo (R$)</label>
                <input value={form.target_amount} onChange={e => setForm(f => ({ ...f, target_amount: e.target.value }))} placeholder="0,00" inputMode="decimal" className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Data limite <span className="text-[#5a5a7a]">(opcional)</span></label>
                <input value={form.target_date} onChange={e => setForm(f => ({ ...f, target_date: e.target.value }))} type="date" className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm [color-scheme:dark]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Descrição <span className="text-[#5a5a7a]">(opcional)</span></label>
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Descreva sua meta..." rows={2} className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm resize-none" />
              </div>
              <button onClick={handleSave} disabled={loading} className="w-full py-3 rounded-xl font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-70 hover:opacity-90 transition-opacity" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
                {loading && <Loader2 className="animate-spin" size={18} />}
                {loading ? 'Salvando...' : editingId ? 'Salvar' : 'Criar meta'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contribution Modal */}
      {modal === 'contribute' && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setModal(null)} />
          <div className="relative w-full max-w-md glass-card p-6 rounded-2xl animate-fade-in">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">Adicionar contribuição</h2>
              <button onClick={() => setModal(null)} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Valor (R$)</label>
                <input value={contribution.amount} onChange={e => setContribution(c => ({ ...c, amount: e.target.value }))} placeholder="0,00" inputMode="decimal" className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-xl font-bold" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Data</label>
                <input value={contribution.date} onChange={e => setContribution(c => ({ ...c, date: e.target.value }))} type="date" className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm [color-scheme:dark]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Observação <span className="text-[#5a5a7a]">(opcional)</span></label>
                <input value={contribution.notes} onChange={e => setContribution(c => ({ ...c, notes: e.target.value }))} placeholder="Ex: Guardei do salário" className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
              </div>
              <button onClick={handleContribute} disabled={loading} className="w-full py-3 rounded-xl font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-70 hover:opacity-90 transition-opacity" style={{ background: 'linear-gradient(135deg, #059669, #10b981)' }}>
                {loading && <Loader2 className="animate-spin" size={18} />}
                {loading ? 'Salvando...' : '💰 Contribuir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
