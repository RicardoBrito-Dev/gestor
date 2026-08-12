import { z } from 'zod'

export const accountSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(100, 'Máximo 100 caracteres'),
  type: z.enum(['checking', 'savings', 'cash', 'investment', 'other'], {
    required_error: 'Tipo é obrigatório',
  }),
  bank: z.string().max(100).optional().nullable(),
  initial_balance: z.number().default(0),
  color: z.string().default('#6366f1'),
  icon: z.string().default('wallet'),
})

export type AccountFormData = z.infer<typeof accountSchema>
