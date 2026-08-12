'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, decimalToCents } from '@/utils/currency'
import { EmptyState } from '@/components/shared/empty-state'
import { CreditCard, Plus, X, Loader2, Pencil, Trash2 } from 'lucide-react'
import type { CreditCard as CreditCardType, Category } from '@/types'
import { generateInstallmentDates } from '@/utils/date'

const CARD_COLORS = ['#8b5cf6', '#6366f1', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#ef4444']

interface CardsClientProps {
  cards: (CreditCardType & { used_amount?: number; available_amount?: number })[]
  categories: Category[]
  householdId: string
  userId: string
}

type ModalType = 'card' | 'purchase' | null

export default function CardsClient({ cards: initial, categories, householdId, userId }: CardsClientProps) {
  const [cards, setCards] = useState(initial)
  const [modal, setModal] = useState<ModalType>(null)
  const [selectedCard, setSelectedCard] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [cardForm, setCardForm] = useState({ name: '', bank: '', limit_amount: '', closing_day: '10', due_day: '20', color: CARD_COLORS[0] })
  const [purchaseForm, setPurchaseForm] = useState({ description: '', total_amount: '', installments: '1', category_id: '', date: new Date().toISOString().split('T')[0] })
  const supabase = createClient()

  const openNewCard = () => {
    setCardForm({ name: '', bank: '', limit_amount: '', closing_day: '10', due_day: '20', color: CARD_COLORS[0] })
    setEditingId(null)
    setModal('card')
  }

  const openEditCard = (card: CreditCardType) => {
    setCardForm({ name: card.name, bank: card.bank || '', limit_amount: (card.limit_amount / 100).toString(), closing_day: card.closing_day.toString(), due_day: card.due_day.toString(), color: card.color })
    setEditingId(card.id)
    setModal('card')
  }

  const openPurchase = (cardId: string) => {
    setSelectedCard(cardId)
    setPurchaseForm({ description: '', total_amount: '', installments: '1', category_id: '', date: new Date().toISOString().split('T')[0] })
    setModal('purchase')
  }

  const handleSaveCard = async () => {
    if (!cardForm.name || !cardForm.limit_amount) return
    setLoading(true)
    const payload = {
      household_id: householdId,
      created_by: userId,
      name: cardForm.name,
      bank: cardForm.bank || null,
      limit_amount: decimalToCents(parseFloat(cardForm.limit_amount.replace(',', '.')) || 0),
      closing_day: parseInt(cardForm.closing_day),
      due_day: parseInt(cardForm.due_day),
      color: cardForm.color,
    }
    if (editingId) {
      const { data } = await supabase.from('credit_cards').update(payload).eq('id', editingId).select('*').single()
      if (data) setCards(prev => prev.map(c => c.id === editingId ? { ...data, used_amount: c.used_amount, available_amount: c.available_amount } as any : c))
    } else {
      const { data } = await supabase.from('credit_cards').insert(payload).select('*').single()
      if (data) setCards(prev => [...prev, { ...data, used_amount: 0, available_amount: data.limit_amount } as any])
    }
    setModal(null)
    setLoading(false)
  }

  const handlePurchase = async () => {
    if (!purchaseForm.description || !purchaseForm.total_amount || !selectedCard) return
    setLoading(true)
    const total = decimalToCents(parseFloat(purchaseForm.total_amount.replace(',', '.')) || 0)
    const numInstallments = parseInt(purchaseForm.installments) || 1

    const { data: cardTx, error } = await supabase.from('card_transactions').insert({
      household_id: householdId,
      card_id: selectedCard,
      created_by: userId,
      description: purchaseForm.description,
      total_amount: total,
      installments: numInstallments,
      date: purchaseForm.date,
      category_id: purchaseForm.category_id || null,
    }).select('*').single()

    if (!error && cardTx) {
      const amountPer = Math.floor(total / numInstallments)
      const remainder = total - amountPer * numInstallments
      const dates = generateInstallmentDates(new Date(purchaseForm.date + 'T00:00:00'), numInstallments)
      await supabase.from('installments').insert(
        dates.map((d, i) => ({
          household_id: householdId,
          card_transaction_id: cardTx.id,
          installment_number: i + 1,
          total_installments: numInstallments,
          amount: i === 0 ? amountPer + remainder : amountPer,
          due_date: d.toISOString().split('T')[0],
        }))
      )
    }
    setModal(null)
    setLoading(false)
  }

  const handleDeleteCard = async (id: string) => {
    if (!confirm('Desativar este cartão?')) return
    await supabase.from('credit_cards').update({ is_active: false }).eq('id', id)
    setCards(prev => prev.filter(c => c.id !== id))
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Cartões de crédito</h2>
          <p className="text-xs text-[#5a5a7a] mt-0.5">{cards.length} cartão(ões) cadastrado(s)</p>
        </div>
        <button onClick={openNewCard} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white hover:opacity-90 transition-opacity" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
          <Plus size={16} /> Novo cartão
        </button>
      </div>

      {cards.length === 0 ? (
        <EmptyState icon={CreditCard} title="Nenhum cartão cadastrado" description="Adicione seus cartões de crédito para controlar os gastos" action={<button onClick={openNewCard} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">Adicionar cartão</button>} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map(card => {
            const usedPct = card.limit_amount > 0 ? Math.min(((card.used_amount || 0) / card.limit_amount) * 100, 100) : 0
            const isOverLimit = usedPct > 80
            return (
              <div key={card.id} className="glass-card p-5 hover:border-[rgba(255,255,255,0.1)] transition-all group">
                {/* Card header */}
                <div className="flex items-start justify-between mb-5">
                  <div>
                    <p className="text-xs text-[#5a5a7a] mb-0.5">{card.bank || 'Cartão'}</p>
                    <p className="font-bold text-white text-lg">{card.name}</p>
                  </div>
                  <div className="flex gap-1">
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEditCard(card)} className="w-7 h-7 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10"><Pencil size={13} /></button>
                      <button onClick={() => handleDeleteCard(card.id)} className="w-7 h-7 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-red-400 hover:bg-red-500/10"><Trash2 size={13} /></button>
                    </div>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${card.color}22` }}>
                      <CreditCard size={20} style={{ color: card.color }} />
                    </div>
                  </div>
                </div>

                {/* Usage */}
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#5a5a7a]">Utilizado</span>
                    <span className={`font-semibold ${isOverLimit ? 'text-red-400' : 'text-white'}`}>{formatCurrency(card.used_amount || 0)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#1e1e35] overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${usedPct}%`, background: isOverLimit ? '#ef4444' : card.color }} />
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#5a5a7a]">Disponível</span>
                    <span className="font-semibold text-emerald-400">{formatCurrency(card.available_amount || 0)}</span>
                  </div>
                  <div className="flex justify-between text-xs pt-1 border-t border-[rgba(255,255,255,0.06)]">
                    <span className="text-[#5a5a7a]">Limite total</span>
                    <span className="text-[#b0b0c8]">{formatCurrency(card.limit_amount)}</span>
                  </div>
                </div>

                <div className="flex justify-between items-center text-xs text-[#5a5a7a] mb-4">
                  <span>Fecha dia {card.closing_day}</span>
                  <span>Vence dia {card.due_day}</span>
                </div>

                <button onClick={() => openPurchase(card.id)} className="w-full py-2.5 rounded-xl text-sm font-medium border border-[rgba(255,255,255,0.1)] text-[#b0b0c8] hover:bg-white/5 transition-all flex items-center justify-center gap-2">
                  <Plus size={14} /> Adicionar compra
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Card Modal */}
      {modal === 'card' && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setModal(null)} />
          <div className="relative w-full max-w-md glass-card p-6 rounded-2xl animate-fade-in">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">{editingId ? 'Editar' : 'Novo'} Cartão</h2>
              <button onClick={() => setModal(null)} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Nome do cartão</label>
                <input value={cardForm.name} onChange={e => setCardForm(f => ({ ...f, name: e.target.value }))} placeholder="Ex: Nubank, Inter Gold..." className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Banco</label>
                  <input value={cardForm.bank} onChange={e => setCardForm(f => ({ ...f, bank: e.target.value }))} placeholder="Ex: Nubank" className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Limite (R$)</label>
                  <input value={cardForm.limit_amount} onChange={e => setCardForm(f => ({ ...f, limit_amount: e.target.value }))} placeholder="5000,00" inputMode="decimal" className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Dia fechamento</label>
                  <input value={cardForm.closing_day} onChange={e => setCardForm(f => ({ ...f, closing_day: e.target.value }))} type="number" min={1} max={31} className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Dia vencimento</label>
                  <input value={cardForm.due_day} onChange={e => setCardForm(f => ({ ...f, due_day: e.target.value }))} type="number" min={1} max={31} className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-2">Cor</label>
                <div className="flex gap-2 flex-wrap">
                  {CARD_COLORS.map(c => <button key={c} type="button" onClick={() => setCardForm(f => ({ ...f, color: c }))} className="w-8 h-8 rounded-full transition-transform hover:scale-110" style={{ background: c, outline: cardForm.color === c ? `3px solid ${c}` : 'none', outlineOffset: '2px' }} />)}
                </div>
              </div>
              <button onClick={handleSaveCard} disabled={loading} className="w-full py-3 rounded-xl font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-70 hover:opacity-90 transition-opacity" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
                {loading && <Loader2 className="animate-spin" size={18} />}
                {loading ? 'Salvando...' : editingId ? 'Salvar' : 'Criar cartão'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Purchase Modal */}
      {modal === 'purchase' && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setModal(null)} />
          <div className="relative w-full max-w-md glass-card p-6 rounded-2xl animate-fade-in">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">Nova compra</h2>
              <button onClick={() => setModal(null)} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Descrição</label>
                <input value={purchaseForm.description} onChange={e => setPurchaseForm(f => ({ ...f, description: e.target.value }))} placeholder="Ex: Notebook, Celular..." className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Valor total (R$)</label>
                  <input value={purchaseForm.total_amount} onChange={e => setPurchaseForm(f => ({ ...f, total_amount: e.target.value }))} placeholder="0,00" inputMode="decimal" className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Parcelas</label>
                  <input value={purchaseForm.installments} onChange={e => setPurchaseForm(f => ({ ...f, installments: e.target.value }))} type="number" min={1} max={72} className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm" />
                </div>
              </div>
              {purchaseForm.total_amount && parseInt(purchaseForm.installments) > 1 && (
                <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-sm text-indigo-300">
                  {purchaseForm.installments}x de {formatCurrency(decimalToCents(parseFloat(purchaseForm.total_amount.replace(',','.')) / parseInt(purchaseForm.installments)))}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Categoria</label>
                <select value={purchaseForm.category_id} onChange={e => setPurchaseForm(f => ({ ...f, category_id: e.target.value }))} className="w-full px-3 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm">
                  <option value="">Sem categoria</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Data da compra</label>
                <input value={purchaseForm.date} onChange={e => setPurchaseForm(f => ({ ...f, date: e.target.value }))} type="date" className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white focus:border-indigo-500 outline-none text-sm [color-scheme:dark]" />
              </div>
              <button onClick={handlePurchase} disabled={loading} className="w-full py-3 rounded-xl font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-70 hover:opacity-90 transition-opacity" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
                {loading && <Loader2 className="animate-spin" size={18} />}
                {loading ? 'Salvando...' : 'Adicionar compra'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
