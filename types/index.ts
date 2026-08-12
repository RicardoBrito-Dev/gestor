export * from './database'

export interface Profile {
  id: string
  full_name: string | null
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface Household {
  id: string
  name: string
  created_at: string
  updated_at: string
}

export interface HouseholdMember {
  id: string
  household_id: string
  user_id: string
  role: 'owner' | 'member'
  created_at: string
  profile?: Profile
}

export interface Category {
  id: string
  household_id: string
  name: string
  type: 'income' | 'expense' | 'both'
  icon: string | null
  color: string | null
  is_default: boolean
  created_at: string
}

export interface Account {
  id: string
  household_id: string
  name: string
  type: 'checking' | 'savings' | 'cash' | 'investment' | 'other'
  bank: string | null
  color: string
  icon: string
  initial_balance: number
  is_active: boolean
  created_by: string | null
  created_at: string
  updated_at: string
  // Computed
  current_balance?: number
}

export interface Transaction {
  id: string
  household_id: string
  account_id: string | null
  category_id: string | null
  created_by: string
  type: 'income' | 'expense' | 'transfer'
  amount: number
  description: string
  notes: string | null
  date: string
  is_paid: boolean
  is_recurring: boolean
  created_at: string
  updated_at: string
  // Relations
  category?: Category
  account?: Account
  creator?: Profile
}

export interface CreditCard {
  id: string
  household_id: string
  name: string
  bank: string | null
  limit_amount: number
  closing_day: number
  due_day: number
  color: string
  is_active: boolean
  created_by: string | null
  created_at: string
  updated_at: string
  // Computed
  used_amount?: number
  available_amount?: number
}

export interface CardTransaction {
  id: string
  household_id: string
  card_id: string
  category_id: string | null
  created_by: string
  description: string
  total_amount: number
  installments: number
  date: string
  notes: string | null
  created_at: string
  updated_at: string
  // Relations
  category?: Category
  card?: CreditCard
  creator?: Profile
  installment_list?: Installment[]
}

export interface Installment {
  id: string
  household_id: string
  card_transaction_id: string
  installment_number: number
  total_installments: number
  amount: number
  due_date: string
  is_paid: boolean
  created_at: string
  // Relations
  transaction?: CardTransaction
}

export interface RecurringTransaction {
  id: string
  household_id: string
  account_id: string | null
  category_id: string | null
  created_by: string
  name: string
  type: 'income' | 'expense'
  amount: number
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly'
  due_day: number | null
  start_date: string
  end_date: string | null
  is_active: boolean
  notes: string | null
  created_at: string
  updated_at: string
  // Relations
  category?: Category
  account?: Account
  // Computed
  next_due_date?: string
  days_until_due?: number
}

export interface Budget {
  id: string
  household_id: string
  month: number
  year: number
  created_at: string
  // Relations
  budget_categories?: BudgetCategory[]
}

export interface BudgetCategory {
  id: string
  budget_id: string
  household_id: string
  category_id: string
  limit_amount: number
  created_at: string
  // Relations
  category?: Category
  // Computed
  spent_amount?: number
  percentage?: number
}

export interface Goal {
  id: string
  household_id: string
  name: string
  description: string | null
  icon: string
  target_amount: number
  current_amount: number
  target_date: string | null
  is_completed: boolean
  created_by: string | null
  created_at: string
  updated_at: string
  // Computed
  progress_percentage?: number
  remaining_amount?: number
  monthly_needed?: number
}

export interface GoalContribution {
  id: string
  goal_id: string
  household_id: string
  user_id: string
  amount: number
  notes: string | null
  date: string
  created_at: string
  // Relations
  user?: Profile
}

export interface DashboardData {
  total_balance: number
  monthly_income: number
  monthly_expenses: number
  predicted_balance: number
  upcoming_bills: RecurringTransaction[]
  top_goals: Goal[]
  monthly_chart_data: MonthlyChartData[]
  category_chart_data: CategoryChartData[]
}

export interface MonthlyChartData {
  month: string
  income: number
  expenses: number
}

export interface CategoryChartData {
  name: string
  value: number
  color: string
  icon: string
}
