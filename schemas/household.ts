import { z } from 'zod'

export const householdSchema = z.object({
  name: z.string().min(1, 'Nome da Casa é obrigatório').max(100, 'Máximo 100 caracteres'),
})

export type HouseholdFormData = z.infer<typeof householdSchema>

export const inviteSchema = z.object({
  email: z.string().email('E-mail inválido').optional(),
})

export type InviteFormData = z.infer<typeof inviteSchema>

export const joinHouseholdSchema = z.object({
  token: z.string().min(1, 'Código de convite é obrigatório'),
})

export type JoinHouseholdFormData = z.infer<typeof joinHouseholdSchema>
