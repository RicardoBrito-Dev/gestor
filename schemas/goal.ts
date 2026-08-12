import { z } from 'zod'

export const goalSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(200),
  description: z.string().max(500).optional().nullable(),
  icon: z.string().default('🎯'),
  target_amount: z.number().positive('Valor objetivo deve ser maior que zero'),
  target_date: z.string().optional().nullable(),
})

export type GoalFormData = z.infer<typeof goalSchema>

export const goalContributionSchema = z.object({
  amount: z.number().positive('Valor deve ser maior que zero'),
  notes: z.string().max(500).optional().nullable(),
  date: z.string().min(1, 'Data é obrigatória'),
})

export type GoalContributionFormData = z.infer<typeof goalContributionSchema>
