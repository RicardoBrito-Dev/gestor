'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/client'
import { Wallet, Loader2, Eye, EyeOff } from 'lucide-react'

const schema = z.object({
  password: z.string().min(8, 'Mínimo 8 caracteres'),
  confirm_password: z.string(),
}).refine(d => d.password === d.confirm_password, { message: 'Senhas não conferem', path: ['confirm_password'] })
type FormData = z.infer<typeof schema>

export default function ResetPasswordPage() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setError(null)
    const { error } = await supabase.auth.updateUser({ password: data.password })
    if (error) { setError(error.message); return }
    router.push('/dashboard')
  }

  return (
    <div className="glass-card p-8">
      <div className="flex flex-col items-center mb-8">
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
          <Wallet className="text-white" size={28} />
        </div>
        <h1 className="text-2xl font-bold text-white">Nova senha</h1>
        <p className="text-sm text-[#8080a0] mt-1">Digite sua nova senha</p>
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Nova senha</label>
          <div className="relative">
            <input {...register('password')} type={showPassword ? 'text' : 'password'} placeholder="Mínimo 8 caracteres" className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none transition-all text-sm pr-12" />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5a5a7a] hover:text-[#b0b0c8]">
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">Confirmar senha</label>
          <input {...register('confirm_password')} type="password" placeholder="Repita a senha" className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none transition-all text-sm" />
          {errors.confirm_password && <p className="mt-1 text-xs text-red-400">{errors.confirm_password.message}</p>}
        </div>
        <button type="submit" disabled={isSubmitting} className="w-full py-3 rounded-xl font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-70" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
          {isSubmitting && <Loader2 className="animate-spin" size={18} />}
          {isSubmitting ? 'Salvando...' : 'Salvar nova senha'}
        </button>
      </form>
    </div>
  )
}
