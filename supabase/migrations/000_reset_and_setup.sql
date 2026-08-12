-- ============================================================
-- CasaFinance — RESET + SETUP COMPLETO
-- Cole tudo isso no SQL Editor e clique RUN
-- ============================================================

-- 1. Limpar tudo
DROP TABLE IF EXISTS goal_contributions CASCADE;
DROP TABLE IF EXISTS goals CASCADE;
DROP TABLE IF EXISTS budget_categories CASCADE;
DROP TABLE IF EXISTS budgets CASCADE;
DROP TABLE IF EXISTS installments CASCADE;
DROP TABLE IF EXISTS card_transactions CASCADE;
DROP TABLE IF EXISTS credit_cards CASCADE;
DROP TABLE IF EXISTS recurring_transactions CASCADE;
DROP TABLE IF EXISTS transactions CASCADE;
DROP TABLE IF EXISTS accounts CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS invitations CASCADE;
DROP TABLE IF EXISTS household_members CASCADE;
DROP TABLE IF EXISTS households CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP FUNCTION IF EXISTS update_updated_at CASCADE;
DROP FUNCTION IF EXISTS handle_new_user CASCADE;
DROP FUNCTION IF EXISTS get_user_household_id CASCADE;
DROP FUNCTION IF EXISTS create_default_categories CASCADE;

-- 2. Extensões
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 3. PROFILES
CREATE TABLE profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   TEXT,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. HOUSEHOLDS
CREATE TABLE households (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. HOUSEHOLD MEMBERS
CREATE TABLE household_members (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id  UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role          TEXT NOT NULL CHECK (role IN ('owner', 'member')) DEFAULT 'member',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(household_id, user_id)
);

-- 6. INVITATIONS
CREATE TABLE invitations (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id  UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  invited_by    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token         TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  email         TEXT,
  status        TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'expired')) DEFAULT 'pending',
  expires_at    TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. CATEGORIES
CREATE TABLE categories (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id  UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  type          TEXT NOT NULL CHECK (type IN ('income', 'expense', 'both')) DEFAULT 'both',
  icon          TEXT,
  color         TEXT,
  is_default    BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. ACCOUNTS
CREATE TABLE accounts (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id    UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  type            TEXT NOT NULL CHECK (type IN ('checking', 'savings', 'cash', 'investment', 'other')),
  bank            TEXT,
  color           TEXT DEFAULT '#6366f1',
  icon            TEXT DEFAULT 'wallet',
  initial_balance INTEGER NOT NULL DEFAULT 0,
  is_active       BOOLEAN DEFAULT TRUE,
  created_by      UUID REFERENCES auth.users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. TRANSACTIONS
CREATE TABLE transactions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id  UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  account_id    UUID REFERENCES accounts(id) ON DELETE SET NULL,
  category_id   UUID REFERENCES categories(id) ON DELETE SET NULL,
  created_by    UUID NOT NULL REFERENCES auth.users(id),
  type          TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
  amount        INTEGER NOT NULL CHECK (amount > 0),
  description   TEXT NOT NULL,
  notes         TEXT,
  date          DATE NOT NULL,
  is_paid       BOOLEAN DEFAULT TRUE,
  is_recurring  BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. CREDIT CARDS
CREATE TABLE credit_cards (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id    UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  bank            TEXT,
  limit_amount    INTEGER NOT NULL CHECK (limit_amount > 0),
  closing_day     INTEGER NOT NULL CHECK (closing_day BETWEEN 1 AND 31),
  due_day         INTEGER NOT NULL CHECK (due_day BETWEEN 1 AND 31),
  color           TEXT DEFAULT '#8b5cf6',
  is_active       BOOLEAN DEFAULT TRUE,
  created_by      UUID REFERENCES auth.users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. CARD TRANSACTIONS
CREATE TABLE card_transactions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id    UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  card_id         UUID NOT NULL REFERENCES credit_cards(id) ON DELETE CASCADE,
  category_id     UUID REFERENCES categories(id) ON DELETE SET NULL,
  created_by      UUID NOT NULL REFERENCES auth.users(id),
  description     TEXT NOT NULL,
  total_amount    INTEGER NOT NULL CHECK (total_amount > 0),
  installments    INTEGER NOT NULL DEFAULT 1 CHECK (installments >= 1),
  date            DATE NOT NULL,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. INSTALLMENTS
CREATE TABLE installments (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id          UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  card_transaction_id   UUID NOT NULL REFERENCES card_transactions(id) ON DELETE CASCADE,
  installment_number    INTEGER NOT NULL,
  total_installments    INTEGER NOT NULL,
  amount                INTEGER NOT NULL CHECK (amount > 0),
  due_date              DATE NOT NULL,
  is_paid               BOOLEAN DEFAULT FALSE,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. RECURRING TRANSACTIONS
CREATE TABLE recurring_transactions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id    UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  account_id      UUID REFERENCES accounts(id) ON DELETE SET NULL,
  category_id     UUID REFERENCES categories(id) ON DELETE SET NULL,
  created_by      UUID NOT NULL REFERENCES auth.users(id),
  name            TEXT NOT NULL,
  type            TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  amount          INTEGER NOT NULL CHECK (amount > 0),
  frequency       TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'yearly')),
  due_day         INTEGER CHECK (due_day BETWEEN 1 AND 31),
  start_date      DATE NOT NULL,
  end_date        DATE,
  is_active       BOOLEAN DEFAULT TRUE,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. BUDGETS
CREATE TABLE budgets (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id    UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  month           INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year            INTEGER NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(household_id, month, year)
);

-- 15. BUDGET CATEGORIES
CREATE TABLE budget_categories (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  budget_id       UUID NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,
  household_id    UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  category_id     UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  limit_amount    INTEGER NOT NULL CHECK (limit_amount > 0),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(budget_id, category_id)
);

-- 16. GOALS
CREATE TABLE goals (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id    UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  description     TEXT,
  icon            TEXT DEFAULT '🎯',
  target_amount   INTEGER NOT NULL CHECK (target_amount > 0),
  current_amount  INTEGER NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
  target_date     DATE,
  is_completed    BOOLEAN DEFAULT FALSE,
  created_by      UUID REFERENCES auth.users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. GOAL CONTRIBUTIONS
CREATE TABLE goal_contributions (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  goal_id      UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  user_id      UUID NOT NULL REFERENCES auth.users(id),
  amount       INTEGER NOT NULL CHECK (amount > 0),
  notes        TEXT,
  date         DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. INDEXES
CREATE INDEX IF NOT EXISTS idx_hm_user ON household_members(user_id);
CREATE INDEX IF NOT EXISTS idx_hm_household ON household_members(household_id);
CREATE INDEX IF NOT EXISTS idx_tx_household ON transactions(household_id);
CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_tx_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_tx_account ON transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_tx_category ON transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_cat_household ON categories(household_id);
CREATE INDEX IF NOT EXISTS idx_acc_household ON accounts(household_id);
CREATE INDEX IF NOT EXISTS idx_inv_token ON invitations(token);
CREATE INDEX IF NOT EXISTS idx_goals_household ON goals(household_id);
CREATE INDEX IF NOT EXISTS idx_install_due ON installments(due_date);

-- 19. FUNÇÃO updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER households_updated_at BEFORE UPDATE ON households FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER accounts_updated_at BEFORE UPDATE ON accounts FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER transactions_updated_at BEFORE UPDATE ON transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER credit_cards_updated_at BEFORE UPDATE ON credit_cards FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER card_transactions_updated_at BEFORE UPDATE ON card_transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER recurring_transactions_updated_at BEFORE UPDATE ON recurring_transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER goals_updated_at BEFORE UPDATE ON goals FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 20. TRIGGER: criar perfil automaticamente no cadastro
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE LOG 'handle_new_user error for %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- 21. FUNÇÃO RLS: pegar household do usuário logado
CREATE OR REPLACE FUNCTION get_user_household_id()
RETURNS UUID AS $$
  SELECT household_id FROM household_members
  WHERE user_id = auth.uid()
  LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 22. RLS em todas as tabelas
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

-- 23. POLICIES
CREATE POLICY "profiles_own" ON profiles FOR ALL USING (id = auth.uid());

CREATE POLICY "households_member" ON households FOR ALL
  USING (id = get_user_household_id());

CREATE POLICY "hm_own" ON household_members FOR ALL
  USING (household_id = get_user_household_id());

CREATE POLICY "invitations_household" ON invitations FOR ALL
  USING (household_id = get_user_household_id());

CREATE POLICY "categories_household" ON categories FOR ALL
  USING (household_id = get_user_household_id());

CREATE POLICY "accounts_household" ON accounts FOR ALL
  USING (household_id = get_user_household_id());

CREATE POLICY "transactions_household" ON transactions FOR ALL
  USING (household_id = get_user_household_id());

CREATE POLICY "credit_cards_household" ON credit_cards FOR ALL
  USING (household_id = get_user_household_id());

CREATE POLICY "card_transactions_household" ON card_transactions FOR ALL
  USING (household_id = get_user_household_id());

CREATE POLICY "installments_household" ON installments FOR ALL
  USING (household_id = get_user_household_id());

CREATE POLICY "recurring_household" ON recurring_transactions FOR ALL
  USING (household_id = get_user_household_id());

CREATE POLICY "budgets_household" ON budgets FOR ALL
  USING (household_id = get_user_household_id());

CREATE POLICY "budget_categories_household" ON budget_categories FOR ALL
  USING (household_id = get_user_household_id());

CREATE POLICY "goals_household" ON goals FOR ALL
  USING (household_id = get_user_household_id());

CREATE POLICY "goal_contributions_household" ON goal_contributions FOR ALL
  USING (household_id = get_user_household_id());

-- 24. FUNÇÃO: criar categorias padrão para nova Casa
CREATE OR REPLACE FUNCTION create_default_categories(p_household_id UUID)
RETURNS VOID AS $$
BEGIN
  INSERT INTO categories (household_id, name, type, icon, color, is_default) VALUES
    -- Despesas
    (p_household_id, 'Alimentação',      'expense', '🍔', '#ef4444', TRUE),
    (p_household_id, 'Moradia',          'expense', '🏠', '#f97316', TRUE),
    (p_household_id, 'Transporte',       'expense', '🚗', '#eab308', TRUE),
    (p_household_id, 'Saúde',            'expense', '❤️', '#ec4899', TRUE),
    (p_household_id, 'Educação',         'expense', '📚', '#8b5cf6', TRUE),
    (p_household_id, 'Lazer',            'expense', '🎮', '#06b6d4', TRUE),
    (p_household_id, 'Vestuário',        'expense', '👗', '#d946ef', TRUE),
    (p_household_id, 'Mercado',          'expense', '🛒', '#f59e0b', TRUE),
    (p_household_id, 'Restaurante',      'expense', '🍽️', '#ef4444', TRUE),
    (p_household_id, 'Streaming',        'expense', '📺', '#6366f1', TRUE),
    (p_household_id, 'Internet/Telefone','expense', '📱', '#0ea5e9', TRUE),
    (p_household_id, 'Energia/Água',     'expense', '💡', '#f59e0b', TRUE),
    (p_household_id, 'Pets',             'expense', '🐾', '#84cc16', TRUE),
    (p_household_id, 'Viagem',           'expense', '✈️', '#10b981', TRUE),
    (p_household_id, 'Outros',           'expense', '📦', '#6b7280', TRUE),
    -- Receitas
    (p_household_id, 'Salário',          'income',  '💼', '#10b981', TRUE),
    (p_household_id, 'Freelance',        'income',  '💻', '#22c55e', TRUE),
    (p_household_id, 'Investimentos',    'income',  '📈', '#06b6d4', TRUE),
    (p_household_id, 'Presente',         'income',  '🎁', '#a855f7', TRUE),
    (p_household_id, 'Outros',           'income',  '💰', '#84cc16', TRUE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
