/**
 * Convert cents (integer) to formatted BRL string
 * Safe – no floating point arithmetic on money
 */
export function formatCurrency(cents: number): string {
  const reais = cents / 100
  return reais.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/**
 * Convert decimal number (e.g. 19.90) to integer cents
 */
export function decimalToCents(decimal: number): number {
  return Math.round(decimal * 100)
}

/**
 * Parse a BRL formatted string to decimal
 */
export function parseCurrency(value: string): number {
  return parseFloat(value.replace(/[^\d,]/g, '').replace(',', '.')) || 0
}

/**
 * Convert a form string input to cents
 */
export function inputToCents(value: string): number {
  return decimalToCents(parseCurrency(value))
}
