'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/client'
import { Home, Eye, EyeOff, Loader2, CheckCircle } from 'lucide-react'

const registerSchema = z.object({
  full_name: z.string().min(2, 'Nome muito curto'),
  email: z.string().email('E-mail inválido'),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
  confirm_password: z.string(),
}).refine(d => d.password === d.confirm_password, {
  message: 'Senhas não conferem',
  path: ['confirm_password'],
})
type RegisterData = z.infer<typeof registerSchema>

const inputClass = "w-full px-4 py-3.5 rounded-xl bg-[#0f0f20] border border-[#2a2a45] text-white placeholder-[#4a4a6a] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all text-sm"

export default function RegisterPage() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const supabase = createClient()

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterData>({
    resolver: zodResolver(registerSchema),
  })

  const onSubmit = async (data: RegisterData) => {
    setError(null)
    const { error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: { data: { full_name: data.full_name }, emailRedirectTo: `${window.location.origin}/onboarding` },
    })
    if (error) { setError(error.message); return }
    // Redirect directly - email confirmation disabled
    router.push('/onboarding')
    router.refresh()
  }

  if (success) {
    return (
      <div className="w-full">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5 bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20">
            <Home size={30} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white">CasaFinance</h1>
        </div>
        <div className="glass-card p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={32} className="text-emerald-400" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Verifique seu e-mail</h2>
          <p className="text-[#8080a0] text-sm leading-relaxed">Enviamos um link de confirmação. Clique nele para ativar sua conta.</p>
          <Link href="/login" className="mt-6 inline-block text-indigo-400 hover:text-indigo-300 text-sm font-medium transition-colors">
            Voltar ao login →
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      {/* Logo */}
      <div className="flex flex-col items-center mb-8">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5 shadow-lg shadow-indigo-500/20 bg-gradient-to-br from-indigo-500 to-violet-600">
          <Home size={30} className="text-white" />
        </div>
        <h1 className="text-3xl font-bold text-white tracking-tight">CasaFinance</h1>
        <p className="text-[#8080a0] mt-2 text-sm">Crie sua conta gratuita</p>
      </div>

      <div className="glass-card p-6 sm:p-8">
        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#b0b0c8] mb-2">Nome completo</label>
            <input {...register('full_name')} type="text" placeholder="Seu nome" autoComplete="name" className={inputClass} />
            {errors.full_name && <p className="mt-1.5 text-xs text-red-400">{errors.full_name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#b0b0c8] mb-2">E-mail</label>
            <input {...register('email')} type="email" placeholder="seu@email.com" autoComplete="email" className={inputClass} />
            {errors.email && <p className="mt-1.5 text-xs text-red-400">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#b0b0c8] mb-2">Senha</label>
            <div className="relative">
              <input {...register('password')} type={showPassword ? 'text' : 'password'} placeholder="Mínimo 8 caracteres" autoComplete="new-password" className={`${inputClass} pr-12`} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#4a4a6a] hover:text-[#b0b0c8] transition-colors">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && <p className="mt-1.5 text-xs text-red-400">{errors.password.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#b0b0c8] mb-2">Confirmar senha</label>
            <input {...register('confirm_password')} type="password" placeholder="Repita a senha" autoComplete="new-password" className={inputClass} />
            {errors.confirm_password && <p className="mt-1.5 text-xs text-red-400">{errors.confirm_password.message}</p>}
          </div>

          <button type="submit" disabled={isSubmitting} className="w-full py-4 rounded-xl font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60 transition-all text-sm mt-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-lg shadow-indigo-500/25">
            {isSubmitting && <Loader2 className="animate-spin" size={18} />}
            {isSubmitting ? 'Criando conta...' : 'Criar conta'}
          </button>
        </form>
      </div>

      <p className="text-center text-sm text-[#60608080] mt-6">
        Já tem conta?{' '}
        <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors">Entrar</Link>
      </p>
    </div>
  )
}
