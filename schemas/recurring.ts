import { z } from 'zod'

export const recurringTransactionSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(200),
  type: z.enum(['income', 'expense']),
  amount: z.number().positive('Valor deve ser maior que zero'),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  due_day: z.number().int().min(1).max(31).optional().nullable(),
  start_date: z.string().min(1, 'Data inicial é obrigatória'),
  end_date: z.string().optional().nullable(),
  category_id: z.string().uuid().optional().nullable(),
  account_id: z.string().uuid().optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
})

export type RecurringFormData = z.infer<typeof recurringTransactionSchema>
