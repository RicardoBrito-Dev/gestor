'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Home, Users, Loader2, Wallet, ArrowRight } from 'lucide-react'

type Tab = 'create' | 'join'

export default function OnboardingPage() {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>('create')
  const [householdName, setHouseholdName] = useState('')
  const [inviteToken, setInviteToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!householdName.trim()) return
    setLoading(true); setError(null)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Não autenticado')

      const householdId = crypto.randomUUID()

      // Insert sem usar .select() para evitar erro de permissão (RLS) já que o usuário ainda não é membro
      const { error: hhError } = await supabase
        .from('households').insert({ id: householdId, name: householdName.trim() })
      if (hhError) throw hhError

      const { error: memberError } = await supabase
        .from('household_members')
        .insert({ household_id: householdId, user_id: user.id, role: 'owner' })
      if (memberError) throw memberError

      await supabase.rpc('create_default_categories', { p_household_id: householdId })
      router.push('/dashboard'); router.refresh()
    } catch (err: any) { setError(err.message) }
    finally { setLoading(false) }
  }

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteToken.trim()) return
    setLoading(true); setError(null)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Não autenticado')

      const { data: invitation, error: invError } = await supabase
        .from('invitations').select('*')
        .eq('token', inviteToken.trim()).eq('status', 'pending')
        .gt('expires_at', new Date().toISOString()).single()
      if (invError || !invitation) throw new Error('Convite inválido ou expirado')

      const { error: memberError } = await supabase
        .from('household_members')
        .insert({ household_id: invitation.household_id, user_id: user.id, role: 'member' })
      if (memberError) throw memberError

      await supabase.from('invitations').update({ status: 'accepted' }).eq('id', invitation.id)
      router.push('/dashboard'); router.refresh()
    } catch (err: any) { setError(err.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#0a0a14] relative overflow-hidden px-4">
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full opacity-20 blur-[120px]" style={{ background: 'radial-gradient(circle, #4f46e5, transparent 70%)' }} />
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full opacity-15 blur-[120px]" style={{ background: 'radial-gradient(circle, #7c3aed, transparent 70%)' }} />

      <div className="relative z-10 w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
            <Wallet className="text-white" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-white">Configure sua Casa</h1>
          <p className="text-sm text-[#8080a0] mt-1">Crie uma nova Casa ou entre em uma existente</p>
        </div>

        {/* Tabs */}
        <div className="glass-card p-1.5 flex gap-1 mb-4">
          {(['create', 'join'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => { setTab(t); setError(null) }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-medium transition-all ${tab === t ? 'bg-indigo-600 text-white' : 'text-[#8080a0] hover:text-white'}`}
            >
              {t === 'create' ? <><Home size={16} /> Criar Casa</> : <><Users size={16} /> Usar convite</>}
            </button>
          ))}
        </div>

        <div className="glass-card p-6">
          {error && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}

          {tab === 'create' ? (
            <form onSubmit={handleCreate} className="space-y-4">
              <p className="text-[#8080a0] text-sm">Dê um nome para a sua Casa. Pode ser o nome da família ou um apelido.</p>
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Nome da Casa</label>
                <input value={householdName} onChange={e => setHouseholdName(e.target.value)} type="text" placeholder="Ex: Casa Brito, Família Silva..." className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none transition-all text-sm" />
              </div>
              <button type="submit" disabled={loading || !householdName.trim()} className="w-full py-3 rounded-xl font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-70 hover:opacity-90 transition-opacity" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
                {loading ? <Loader2 className="animate-spin" size={18} /> : <ArrowRight size={18} />}
                {loading ? 'Criando...' : 'Criar e entrar'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleJoin} className="space-y-4">
              <p className="text-[#8080a0] text-sm">Insira o código de convite enviado pelo dono da Casa.</p>
              <div>
                <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Código do convite</label>
                <input value={inviteToken} onChange={e => setInviteToken(e.target.value)} type="text" placeholder="Cole o código aqui" className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none transition-all text-sm font-mono" />
              </div>
              <button type="submit" disabled={loading || !inviteToken.trim()} className="w-full py-3 rounded-xl font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-70 hover:opacity-90 transition-opacity" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
                {loading ? <Loader2 className="animate-spin" size={18} /> : <ArrowRight size={18} />}
                {loading ? 'Entrando...' : 'Entrar na Casa'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
