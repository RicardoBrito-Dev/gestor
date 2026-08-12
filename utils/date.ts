/**
 * Format a date string (YYYY-MM-DD) to Brazilian locale
 */
export function formatDate(dateStr: string, opts?: Intl.DateTimeFormatOptions): string {
  if (!dateStr) return ''
  const date = new Date(dateStr + 'T00:00:00')
  return date.toLocaleDateString('pt-BR', opts || { day: '2-digit', month: '2-digit', year: 'numeric' })
}

/**
 * Get number of days until a future date
 */
export function getDaysUntil(dateStr: string): number {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const target = new Date(dateStr + 'T00:00:00')
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
}

/**
 * Get month name in Portuguese
 */
export function getMonthName(month: number): string {
  const date = new Date(2024, month - 1, 1)
  return date.toLocaleDateString('pt-BR', { month: 'long' })
}

/**
 * Generate dates for installments based on card closing/due day
 */
export function generateInstallmentDates(purchaseDate: Date, installments: number): Date[] {
  const dates: Date[] = []
  for (let i = 0; i < installments; i++) {
    const d = new Date(purchaseDate)
    d.setMonth(d.getMonth() + i + 1)
    dates.push(d)
  }
  return dates
}

/**
 * Get relative time string in Portuguese
 */
export function getRelativeTime(dateStr: string): string {
  const days = getDaysUntil(dateStr)
  if (days === 0) return 'Hoje'
  if (days === 1) return 'Amanhã'
  if (days === -1) return 'Ontem'
  if (days > 0) return `Em ${days} dias`
  return `Há ${Math.abs(days)} dias`
}
