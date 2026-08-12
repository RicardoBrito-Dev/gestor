export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          avatar_url?: string | null
          updated_at?: string
        }
      }
      households: {
        Row: {
          id: string
          name: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          updated_at?: string
        }
      }
      household_members: {
        Row: {
          id: string
          household_id: string
          user_id: string
          role: 'owner' | 'member'
          created_at: string
        }
        Insert: {
          id?: string
          household_id: string
          user_id: string
          role?: 'owner' | 'member'
          created_at?: string
        }
        Update: {
          role?: 'owner' | 'member'
        }
      }
      invitations: {
        Row: {
          id: string
          household_id: string
          invited_by: string
          token: string
          email: string | null
          status: 'pending' | 'accepted' | 'expired'
          expires_at: string
          created_at: string
        }
        Insert: {
          id?: string
          household_id: string
          invited_by: string
          token?: string
          email?: string | null
          status?: 'pending' | 'accepted' | 'expired'
          expires_at?: string
          created_at?: string
        }
        Update: {
          status?: 'pending' | 'accepted' | 'expired'
        }
      }
      categories: {
        Row: {
          id: string
          household_id: string
          name: string
          type: 'income' | 'expense' | 'both'
          icon: string | null
          color: string | null
          is_default: boolean
          created_at: string
        }
        Insert: {
          id?: string
          household_id: string
          name: string
          type?: 'income' | 'expense' | 'both'
          icon?: string | null
          color?: string | null
          is_default?: boolean
          created_at?: string
        }
        Update: {
          name?: string
          type?: 'income' | 'expense' | 'both'
          icon?: string | null
          color?: string | null
        }
      }
      accounts: {
        Row: {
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
        }
        Insert: {
          id?: string
          household_id: string
          name: string
          type: 'checking' | 'savings' | 'cash' | 'investment' | 'other'
          bank?: string | null
          color?: string
          icon?: string
          initial_balance?: number
          is_active?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          type?: 'checking' | 'savings' | 'cash' | 'investment' | 'other'
          bank?: string | null
          color?: string
          icon?: string
          initial_balance?: number
          is_active?: boolean
          updated_at?: string
        }
      }
      transactions: {
        Row: {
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
        }
        Insert: {
          id?: string
          household_id: string
          account_id?: string | null
          category_id?: string | null
          created_by: string
          type: 'income' | 'expense' | 'transfer'
          amount: number
          description: string
          notes?: string | null
          date: string
          is_paid?: boolean
          is_recurring?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          category_id?: string | null
          type?: 'income' | 'expense' | 'transfer'
          amount?: number
          description?: string
          notes?: string | null
          date?: string
          is_paid?: boolean
          updated_at?: string
        }
      }
      credit_cards: {
        Row: {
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
        }
        Insert: {
          id?: string
          household_id: string
          name: string
          bank?: string | null
          limit_amount: number
          closing_day: number
          due_day: number
          color?: string
          is_active?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          bank?: string | null
          limit_amount?: number
          closing_day?: number
          due_day?: number
          color?: string
          is_active?: boolean
          updated_at?: string
        }
      }
      card_transactions: {
        Row: {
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
        }
        Insert: {
          id?: string
          household_id: string
          card_id: string
          category_id?: string | null
          created_by: string
          description: string
          total_amount: number
          installments?: number
          date: string
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          description?: string
          total_amount?: number
          installments?: number
          date?: string
          notes?: string | null
          updated_at?: string
        }
      }
      installments: {
        Row: {
          id: string
          household_id: string
          card_transaction_id: string
          installment_number: number
          total_installments: number
          amount: number
          due_date: string
          is_paid: boolean
          created_at: string
        }
        Insert: {
          id?: string
          household_id: string
          card_transaction_id: string
          installment_number: number
          total_installments: number
          amount: number
          due_date: string
          is_paid?: boolean
          created_at?: string
        }
        Update: {
          is_paid?: boolean
        }
      }
      recurring_transactions: {
        Row: {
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
        }
        Insert: {
          id?: string
          household_id: string
          account_id?: string | null
          category_id?: string | null
          created_by: string
          name: string
          type: 'income' | 'expense'
          amount: number
          frequency: 'daily' | 'weekly' | 'monthly' | 'yearly'
          due_day?: number | null
          start_date: string
          end_date?: string | null
          is_active?: boolean
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          amount?: number
          frequency?: 'daily' | 'weekly' | 'monthly' | 'yearly'
          due_day?: number | null
          start_date?: string
          end_date?: string | null
          is_active?: boolean
          notes?: string | null
          updated_at?: string
        }
      }
      budgets: {
        Row: {
          id: string
          household_id: string
          month: number
          year: number
          created_at: string
        }
        Insert: {
          id?: string
          household_id: string
          month: number
          year: number
          created_at?: string
        }
        Update: {
          month?: number
          year?: number
        }
      }
      budget_categories: {
        Row: {
          id: string
          budget_id: string
          household_id: string
          category_id: string
          limit_amount: number
          created_at: string
        }
        Insert: {
          id?: string
          budget_id: string
          household_id: string
          category_id: string
          limit_amount: number
          created_at?: string
        }
        Update: {
          limit_amount?: number
        }
      }
      goals: {
        Row: {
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
        }
        Insert: {
          id?: string
          household_id: string
          name: string
          description?: string | null
          icon?: string
          target_amount: number
          current_amount?: number
          target_date?: string | null
          is_completed?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          description?: string | null
          icon?: string
          target_amount?: number
          current_amount?: number
          target_date?: string | null
          is_completed?: boolean
          updated_at?: string
        }
      }
      goal_contributions: {
        Row: {
          id: string
          goal_id: string
          household_id: string
          user_id: string
          amount: number
          notes: string | null
          date: string
          created_at: string
        }
        Insert: {
          id?: string
          goal_id: string
          household_id: string
          user_id: string
          amount: number
          notes?: string | null
          date?: string
          created_at?: string
        }
        Update: {
          amount?: number
          notes?: string | null
          date?: string
        }
      }
    }
    Functions: {
      get_user_household_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      create_default_categories: {
        Args: { p_household_id: string }
        Returns: void
      }
    }
  }
}

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type InsertTables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert']
export type UpdateTables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update']
