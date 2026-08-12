import { z } from 'zod'

export const budgetCategorySchema = z.object({
  category_id: z.string().uuid('Categoria inválida'),
  limit_amount: z.number().positive('Limite deve ser maior que zero'),
})

export const budgetSchema = z.object({
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
  categories: z.array(budgetCategorySchema).min(1, 'Adicione pelo menos uma categoria'),
})

export type BudgetFormData = z.infer<typeof budgetSchema>
