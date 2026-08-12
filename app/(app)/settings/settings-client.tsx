'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { User, Settings, Users, LogOut, Copy, Check, Link2, Loader2, Crown, Trash2 } from 'lucide-react'
import type { User as SupabaseUser } from '@supabase/supabase-js'

interface SettingsClientProps {
  user: SupabaseUser
  profile: any
  household: any
  members: any[]
  invitations: any[]
  role: string
  householdId: string
}

export default function SettingsClient({ user, profile, household, members, invitations, role, householdId }: SettingsClientProps) {
  const router = useRouter()
  const supabase = createClient()

  const [profileForm, setProfileForm] = useState({ full_name: profile?.full_name || '' })
  const [householdForm, setHouseholdForm] = useState({ name: household?.name || '' })
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingHousehold, setSavingHousehold] = useState(false)
  const [inviteLoading, setInviteLoading] = useState(false)
  const [generatedInvite, setGeneratedInvite] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const handleSaveProfile = async () => {
    setSavingProfile(true)
    await supabase.from('profiles').upsert({
      id: user.id,
      full_name: profileForm.full_name,
      updated_at: new Date().toISOString(),
    })
    setSavingProfile(false)
    router.refresh()
  }

  const handleSaveHousehold = async () => {
    if (role !== 'owner') return
    setSavingHousehold(true)
    await supabase.from('households').update({ name: householdForm.name }).eq('id', householdId)
    setSavingHousehold(false)
    router.refresh()
  }

  const handleGenerateInvite = async () => {
    setInviteLoading(true)
    const token = crypto.randomUUID()
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7)

    await supabase.from('invitations').insert({
      household_id: householdId,
      invited_by: user.id,
      token,
      expires_at: expiresAt.toISOString(),
    })

    setGeneratedInvite(token)
    setInviteLoading(false)
  }

  const handleCopy = () => {
    if (generatedInvite) {
      navigator.clipboard.writeText(generatedInvite)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="space-y-8 max-w-3xl mx-auto w-full animate-fade-in">
      {/* Profile */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center"><User size={16} className="text-indigo-400" /></div>
          <h2 className="text-base font-semibold text-white">Perfil</h2>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-4 pb-4 border-b border-[rgba(255,255,255,0.06)]">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold text-white flex-shrink-0 bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20">
              {(profileForm.full_name || user.email || '?')[0].toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-white">{profileForm.full_name || 'Sem nome'}</p>
              <p className="text-sm text-[#5a5a7a]">{user.email}</p>
              <p className="text-xs text-indigo-400 mt-1 capitalize">{role === 'owner' ? '👑 Proprietário' : '👤 Membro'}</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Nome completo</label>
            <input
              value={profileForm.full_name}
              onChange={e => setProfileForm(f => ({ ...f, full_name: e.target.value }))}
              placeholder="Seu nome"
              className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm"
            />
          </div>

          <button onClick={handleSaveProfile} disabled={savingProfile} className="flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-white disabled:opacity-70 transition-all bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-lg shadow-indigo-500/25">
            {savingProfile && <Loader2 className="animate-spin" size={16} />}
            {savingProfile ? 'Salvando...' : 'Salvar perfil'}
          </button>
        </div>
      </div>

      {/* Household */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center"><Settings size={16} className="text-purple-400" /></div>
          <h2 className="text-base font-semibold text-white">Sua Casa</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Nome da Casa</label>
            <input
              value={householdForm.name}
              onChange={e => setHouseholdForm(f => ({ ...f, name: e.target.value }))}
              disabled={role !== 'owner'}
              className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none text-sm disabled:opacity-60"
            />
          </div>
          {role === 'owner' && (
            <button onClick={handleSaveHousehold} disabled={savingHousehold} className="flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-white disabled:opacity-70 transition-all bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-lg shadow-indigo-500/25">
              {savingHousehold && <Loader2 className="animate-spin" size={16} />}
              {savingHousehold ? 'Salvando...' : 'Salvar nome'}
            </button>
          )}
        </div>
      </div>

      {/* Members */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center"><Users size={16} className="text-emerald-400" /></div>
            <h2 className="text-base font-semibold text-white">Membros</h2>
          </div>
          {role === 'owner' && (
            <button onClick={handleGenerateInvite} disabled={inviteLoading} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10 transition-all">
              {inviteLoading ? <Loader2 className="animate-spin" size={14} /> : <Link2 size={14} />}
              Gerar convite
            </button>
          )}
        </div>

        {generatedInvite && (
          <div className="mb-4 p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
            <p className="text-xs text-indigo-400 mb-2 font-medium">🎉 Código gerado! Válido por 7 dias:</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs font-mono text-white bg-[#161628] px-3 py-2 rounded-lg overflow-auto">{generatedInvite}</code>
              <button onClick={handleCopy} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10 transition-all flex-shrink-0">
                {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              </button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {members.map((member: any) => (
            <div key={member.id} className="flex items-center gap-3 p-3 rounded-xl bg-[#161628]">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold text-white flex-shrink-0 bg-gradient-to-br from-indigo-500 to-violet-600">
                {(member.profile?.full_name || member.user_id)[0].toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{member.profile?.full_name || 'Usuário'}</p>
                <p className="text-xs text-[#5a5a7a] truncate">{member.user_id === user.id ? 'Você' : ''}</p>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                {member.role === 'owner' ? (
                  <span className="flex items-center gap-1 text-xs font-medium text-yellow-400 bg-yellow-500/10 px-2 py-1 rounded-full">
                    <Crown size={10} /> Proprietário
                  </span>
                ) : (
                  <span className="text-xs text-[#5a5a7a] bg-[#0a0a14] px-2 py-1 rounded-full">Membro</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Danger Zone / Logout */}
      <div className="glass-card p-5 border-red-500/10">
        <h2 className="text-base font-semibold text-white mb-4">Conta</h2>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-red-400 border border-red-500/20 hover:bg-red-500/10 transition-all"
        >
          <LogOut size={16} />
          Sair da conta
        </button>
      </div>
    </div>
  )
}
