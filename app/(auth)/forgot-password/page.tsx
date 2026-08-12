'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/client'
import { Wallet, Loader2, ArrowLeft } from 'lucide-react'

const schema = z.object({ email: z.string().email('E-mail inválido') })
type FormData = z.infer<typeof schema>

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setError(null)
    const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) { setError(error.message); return }
    setSent(true)
  }

  return (
    <div className="glass-card p-8">
      <div className="flex flex-col items-center mb-8">
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
          <Wallet className="text-white" size={28} />
        </div>
        <h1 className="text-2xl font-bold text-white">{sent ? 'E-mail enviado!' : 'Recuperar senha'}</h1>
        <p className="text-sm text-[#8080a0] mt-1 text-center">
          {sent ? 'Verifique sua caixa de entrada e clique no link' : 'Informe seu e-mail para receber as instruções'}
        </p>
      </div>

      {!sent ? (
        <>
          {error && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#b0b0c8] mb-1.5">E-mail</label>
              <input {...register('email')} type="email" placeholder="seu@email.com" className="w-full px-4 py-3 rounded-xl bg-[#161628] border border-[#3a3a5c] text-white placeholder-[#5a5a7a] focus:border-indigo-500 outline-none transition-all text-sm" />
              {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
            </div>
            <button type="submit" disabled={isSubmitting} className="w-full py-3 rounded-xl font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-70" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
              {isSubmitting && <Loader2 className="animate-spin" size={18} />}
              {isSubmitting ? 'Enviando...' : 'Enviar link'}
            </button>
          </form>
        </>
      ) : (
        <div className="text-center text-6xl py-4">📧</div>
      )}

      <Link href="/login" className="mt-6 flex items-center justify-center gap-2 text-sm text-[#8080a0] hover:text-[#b0b0c8] transition-colors">
        <ArrowLeft size={16} /> Voltar ao login
      </Link>
    </div>
  )
}
