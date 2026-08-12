import { z } from 'zod'

export const creditCardSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(100),
  bank: z.string().max(100).optional().nullable(),
  limit_amount: z.number().positive('Limite deve ser maior que zero'),
  closing_day: z.number().int().min(1).max(31, 'Dia inválido'),
  due_day: z.number().int().min(1).max(31, 'Dia inválido'),
  color: z.string().default('#8b5cf6'),
})

export type CreditCardFormData = z.infer<typeof creditCardSchema>

export const cardTransactionSchema = z.object({
  description: z.string().min(1, 'Descrição é obrigatória').max(200),
  total_amount: z.number().positive('Valor deve ser maior que zero'),
  installments: z.number().int().min(1).max(72).default(1),
  category_id: z.string().uuid().optional().nullable(),
  date: z.string().min(1, 'Data é obrigatória'),
  notes: z.string().max(500).optional().nullable(),
})

export type CardTransactionFormData = z.infer<typeof cardTransactionSchema>
