'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, decimalToCents } from '@/utils/currency'
import { EmptyState } from '@/components/shared/empty-state'
import { Wallet, Plus, Pencil, Trash2, X, Loader2, TrendingUp, Banknote, PiggyBank, BarChart3 } from 'lucide-react'
import type { Account } from '@/types'

const accountTypeLabels = {
  checking: { label: 'Conta Corrente', icon: Wallet },
  savings: { label: 'Poupança', icon: PiggyBank },
  cash: { label: 'Dinheiro', icon: Banknote },
  investment: { label: 'Investimento', icon: BarChart3 },
  other: { label: 'Outro', icon: Wallet },
}

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#06b6d4', '#10b981', '#f59e0b', '#ef4444']

interface AccountsClientProps {
  accounts: (Account & { current_balance?: number })[]
  householdId: string
  userId: string
}

export default function AccountsClient({ accounts: initial, householdId, userId }: AccountsClientProps) {
  const [accounts, setAccounts] = useState(initial)
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', type: 'checking', bank: '', initial_balance: '', color: COLORS[0] })
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  const totalBalance = accounts.reduce((s, a) => s + (a.current_balance || 0), 0)

  const openCreate = () => {
    setForm({ name: '', type: 'checking', bank: '', initial_balance: '', color: COLORS[0] })
    setEditingId(null)
    setShowModal(true)
  }

  const openEdit = (a: Account) => {
    setForm({ name: a.name, type: a.type, bank: a.bank || '', initial_balance: (a.initial_balance / 100).toString(), color: a.color })
    setEditingId(a.id)
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.name) return
    setLoading(true)
    const payload = {
      household_id: householdId,
      created_by: userId,
      name: form.name,
      type: form.type as any,
      bank: form.bank || null,
      initial_balance: decimalToCents(parseFloat(form.initial_balance.replace(',', '.')) || 0),
      color: form.color,
      icon: 'wallet',
    }

    if (editingId) {
      const { data, error } = await supabase.from('accounts').update(payload).eq('id', editingId).select('*').single()
      if (!error && data) setAccounts(prev => prev.map(a => a.id === editingId ? { ...data, current_balance: a.current_balance } as any : a))
    } else {
      const { data, error } = await supabase.from('accounts').insert(payload).select('*').single()
      if (!error && data) setAccounts(prev => [...prev, { ...data, current_balance: data.initial_balance } as any])
    }
    setShowModal(false)
    setLoading(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Desativar esta conta?')) return
    const { error } = await supabase.from('accounts').update({ is_active: false }).eq('id', id)
    if (!error) setAccounts(prev => prev.filter(a => a.id !== id))
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto w-full animate-fade-in">
      {/* Total balance */}
      <div className="glass-card p-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-gradient-to-br from-indigo-500 to-violet-500" />
        <p className="text-sm text-[#8080a0] mb-1">Saldo Total</p>
        <p className={`text-4xl font-bold ${totalBalance >= 0 ? 'text-white' : 'text-red-400'}`}>{formatCurrency(totalBalance)}</p>
        <p className="text-xs text-[#5a5a7a] mt-1">{accounts.length} conta{accounts.length !== 1 ? 's' : ''}</p>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-white">Suas contas</h2>
        <button onClick={openCreate} className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-lg shadow-indigo-500/25">
          <Plus size={16} /> Nova conta
        </button>
      </div>

      {/* Accounts Grid */}
      {accounts.length === 0 ? (
        <EmptyState icon={Wallet} title="Nenhuma conta cadastrada" description="Adicione suas contas bancárias, carteiras e dinheiro em espécie" action={<button onClick={openCreate} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">Adicionar conta</button>} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.map(account => {
            const TypeIcon = accountTypeLabels[account.type]?.icon || Wallet
            const balance = account.current_balance || 0
            return (
              <div key={account.id} className="glass-card p-5 hover:border-[rgba(255,255,255,0.1)] transition-all group">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${account.color}22` }}>
                      <TypeIcon size={20} style={{ color: account.color }} />
                    </div>
                    <div>
                      <p className="font-semibold text-white">{account.name}</p>
                      <p className="text-xs text-[#5a5a7a]">{accountTypeLabels[account.type]?.label}{account.bank ? ` • ${account.bank}` : ''}</p>
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(account)} className="w-7 h-7 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10 transition-all"><Pencil size={13} /></button>
                    <button onClick={() => handleDelete(account.id)} className="w-7 h-7 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-red-400 hover:bg-red-500/10 transition-all"><Trash2 size={13} /></button>
                  </div>
                </div>
                <p className={`text-2xl font-bold ${balance >= 0 ? 'text-white' : 'text-red-400'}`}>{formatCurrency(balance)}</p>
                <p className="text-xs text-[#5a5a7a] mt-1">Saldo inicial: {formatCurrency(account.initial_balance)}</p>
                <div className="mt-3 pt-3 border-t border-[rgba(255,255,255,0.06)]">
                  <div className="h-1.5 rounded-full bg-[#1e1e35] overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(Math.abs(balance) / Math.max(Math.abs(account.initial_balance || 1), 1) * 100, 100)}%`, background: balance >= 0 ? account.color : '#ef4444' }} />
                  </div>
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
          <div className="relative w-full max-w-md glass-card p-6 rounded-2xl animate-fade-in">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">{editingId ? 'Editar' : 'Nova'} Conta</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Nome</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ex: Nubank, Caixa..." className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Tipo</label>
                  <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm">
                    {Object.entries(accountTypeLabels).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Banco</label>
                  <input value={form.bank} onChange={e => setForm(f => ({ ...f, bank: e.target.value }))} placeholder="Ex: Bradesco" className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Saldo inicial</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5a5a7a] text-sm">R$</span>
                  <input value={form.initial_balance} onChange={e => setForm(f => ({ ...f, initial_balance: e.target.value }))} placeholder="0,00" inputMode="decimal" className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-2">Cor</label>
                <div className="flex gap-2 flex-wrap">
                  {COLORS.map(c => (
                    <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))} className="w-8 h-8 rounded-full transition-transform hover:scale-110" style={{ background: c, outline: form.color === c ? `3px solid ${c}` : 'none', outlineOffset: '2px' }} />
                  ))}
                </div>
              </div>
              <button onClick={handleSave} disabled={loading || !form.name} className="w-full py-4 rounded-xl font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-70 transition-all bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-lg shadow-indigo-500/25">
                {loading && <Loader2 className="animate-spin" size={18} />}
                {loading ? 'Salvando...' : editingId ? 'Salvar' : 'Criar conta'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
