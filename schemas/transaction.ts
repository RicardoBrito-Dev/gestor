import { z } from 'zod'

export const transactionSchema = z.object({
  type: z.enum(['income', 'expense', 'transfer']),
  amount: z.number({ required_error: 'Informe o valor' }).positive('Valor deve ser positivo'),
  description: z.string().min(1, 'Informe a descrição').max(200),
  date: z.string().min(1, 'Informe a data'),
  category_id: z.string().optional(),
  account_id: z.string().optional(),
  notes: z.string().max(500).optional(),
  is_paid: z.boolean().default(true),
})

export type TransactionFormData = z.infer<typeof transactionSchema>
