-- ============================================================
-- CasaFinance — Migration 002: RLS Policies
-- ============================================================

-- ============================================================
-- FUNÇÃO AUXILIAR: retorna o household_id do usuário atual
-- ============================================================
CREATE OR REPLACE FUNCTION get_user_household_id()
RETURNS UUID AS $$
  SELECT household_id FROM household_members
  WHERE user_id = auth.uid()
  LIMIT 1;
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- ============================================================
-- HABILITAR RLS EM TODAS AS TABELAS
-- ============================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE households ENABLE ROW LEVEL SECURITY;
ALTER TABLE household_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE card_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_contributions ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- PROFILES
-- ============================================================
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (id = auth.uid());

CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (id = auth.uid());

-- Permite visualizar perfis de membros do mesmo household
CREATE POLICY "profiles_select_household" ON profiles
  FOR SELECT USING (
    id IN (
      SELECT user_id FROM household_members
      WHERE household_id = get_user_household_id()
    )
  );

-- ============================================================
-- HOUSEHOLDS
-- ============================================================
CREATE POLICY "households_select" ON households
  FOR SELECT USING (id = get_user_household_id());

CREATE POLICY "households_insert" ON households
  FOR INSERT WITH CHECK (TRUE); -- qualquer usuário autenticado pode criar

CREATE POLICY "households_update" ON households
  FOR UPDATE USING (
    id = get_user_household_id()
    AND EXISTS (
      SELECT 1 FROM household_members
      WHERE household_id = households.id
      AND user_id = auth.uid()
      AND role = 'owner'
    )
  );

-- ============================================================
-- HOUSEHOLD MEMBERS
-- ============================================================
CREATE POLICY "household_members_select" ON household_members
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "household_members_insert" ON household_members
  FOR INSERT WITH CHECK (TRUE); -- controlado pela lógica de convite

CREATE POLICY "household_members_delete" ON household_members
  FOR DELETE USING (
    household_id = get_user_household_id()
    AND (
      user_id = auth.uid() -- pode sair da casa
      OR EXISTS ( -- owner pode remover membros
        SELECT 1 FROM household_members
        WHERE household_id = household_members.household_id
        AND user_id = auth.uid()
        AND role = 'owner'
      )
    )
  );

-- ============================================================
-- INVITATIONS
-- ============================================================
CREATE POLICY "invitations_select" ON invitations
  FOR SELECT USING (
    household_id = get_user_household_id()
    OR token IS NOT NULL -- permite ver pelo token para aceitar convite
  );

CREATE POLICY "invitations_insert" ON invitations
  FOR INSERT WITH CHECK (
    household_id = get_user_household_id()
    AND invited_by = auth.uid()
  );

CREATE POLICY "invitations_update" ON invitations
  FOR UPDATE USING (
    household_id = get_user_household_id()
    OR TRUE -- permite atualizar status ao aceitar
  );

-- ============================================================
-- CATEGORIES
-- ============================================================
CREATE POLICY "categories_select" ON categories
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "categories_insert" ON categories
  FOR INSERT WITH CHECK (household_id = get_user_household_id());

CREATE POLICY "categories_update" ON categories
  FOR UPDATE USING (household_id = get_user_household_id());

CREATE POLICY "categories_delete" ON categories
  FOR DELETE USING (
    household_id = get_user_household_id()
    AND is_default = FALSE
  );

-- ============================================================
-- ACCOUNTS
-- ============================================================
CREATE POLICY "accounts_select" ON accounts
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "accounts_insert" ON accounts
  FOR INSERT WITH CHECK (
    household_id = get_user_household_id()
    AND created_by = auth.uid()
  );

CREATE POLICY "accounts_update" ON accounts
  FOR UPDATE USING (household_id = get_user_household_id());

CREATE POLICY "accounts_delete" ON accounts
  FOR DELETE USING (household_id = get_user_household_id());

-- ============================================================
-- TRANSACTIONS
-- ============================================================
CREATE POLICY "transactions_select" ON transactions
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "transactions_insert" ON transactions
  FOR INSERT WITH CHECK (
    household_id = get_user_household_id()
    AND created_by = auth.uid()
  );

CREATE POLICY "transactions_update" ON transactions
  FOR UPDATE USING (household_id = get_user_household_id());

CREATE POLICY "transactions_delete" ON transactions
  FOR DELETE USING (household_id = get_user_household_id());

-- ============================================================
-- CREDIT CARDS
-- ============================================================
CREATE POLICY "credit_cards_select" ON credit_cards
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "credit_cards_insert" ON credit_cards
  FOR INSERT WITH CHECK (
    household_id = get_user_household_id()
    AND created_by = auth.uid()
  );

CREATE POLICY "credit_cards_update" ON credit_cards
  FOR UPDATE USING (household_id = get_user_household_id());

CREATE POLICY "credit_cards_delete" ON credit_cards
  FOR DELETE USING (household_id = get_user_household_id());

-- ============================================================
-- CARD TRANSACTIONS
-- ============================================================
CREATE POLICY "card_transactions_select" ON card_transactions
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "card_transactions_insert" ON card_transactions
  FOR INSERT WITH CHECK (
    household_id = get_user_household_id()
    AND created_by = auth.uid()
  );

CREATE POLICY "card_transactions_update" ON card_transactions
  FOR UPDATE USING (household_id = get_user_household_id());

CREATE POLICY "card_transactions_delete" ON card_transactions
  FOR DELETE USING (household_id = get_user_household_id());

-- ============================================================
-- INSTALLMENTS
-- ============================================================
CREATE POLICY "installments_select" ON installments
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "installments_insert" ON installments
  FOR INSERT WITH CHECK (household_id = get_user_household_id());

CREATE POLICY "installments_update" ON installments
  FOR UPDATE USING (household_id = get_user_household_id());

CREATE POLICY "installments_delete" ON installments
  FOR DELETE USING (household_id = get_user_household_id());

-- ============================================================
-- RECURRING TRANSACTIONS
-- ============================================================
CREATE POLICY "recurring_transactions_select" ON recurring_transactions
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "recurring_transactions_insert" ON recurring_transactions
  FOR INSERT WITH CHECK (
    household_id = get_user_household_id()
    AND created_by = auth.uid()
  );

CREATE POLICY "recurring_transactions_update" ON recurring_transactions
  FOR UPDATE USING (household_id = get_user_household_id());

CREATE POLICY "recurring_transactions_delete" ON recurring_transactions
  FOR DELETE USING (household_id = get_user_household_id());

-- ============================================================
-- BUDGETS
-- ============================================================
CREATE POLICY "budgets_select" ON budgets
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "budgets_insert" ON budgets
  FOR INSERT WITH CHECK (household_id = get_user_household_id());

CREATE POLICY "budgets_update" ON budgets
  FOR UPDATE USING (household_id = get_user_household_id());

CREATE POLICY "budgets_delete" ON budgets
  FOR DELETE USING (household_id = get_user_household_id());

-- ============================================================
-- BUDGET CATEGORIES
-- ============================================================
CREATE POLICY "budget_categories_select" ON budget_categories
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "budget_categories_insert" ON budget_categories
  FOR INSERT WITH CHECK (household_id = get_user_household_id());

CREATE POLICY "budget_categories_update" ON budget_categories
  FOR UPDATE USING (household_id = get_user_household_id());

CREATE POLICY "budget_categories_delete" ON budget_categories
  FOR DELETE USING (household_id = get_user_household_id());

-- ============================================================
-- GOALS
-- ============================================================
CREATE POLICY "goals_select" ON goals
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "goals_insert" ON goals
  FOR INSERT WITH CHECK (
    household_id = get_user_household_id()
    AND created_by = auth.uid()
  );

CREATE POLICY "goals_update" ON goals
  FOR UPDATE USING (household_id = get_user_household_id());

CREATE POLICY "goals_delete" ON goals
  FOR DELETE USING (household_id = get_user_household_id());

-- ============================================================
-- GOAL CONTRIBUTIONS
-- ============================================================
CREATE POLICY "goal_contributions_select" ON goal_contributions
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "goal_contributions_insert" ON goal_contributions
  FOR INSERT WITH CHECK (
    household_id = get_user_household_id()
    AND user_id = auth.uid()
  );

CREATE POLICY "goal_contributions_delete" ON goal_contributions
  FOR DELETE USING (
    household_id = get_user_household_id()
    AND user_id = auth.uid()
  );
