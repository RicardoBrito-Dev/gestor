-- ============================================================
-- CasaFinance — Migration 003: Categorias Padrão e Seed
-- ============================================================
-- Função para criar categorias padrão quando um household é criado

CREATE OR REPLACE FUNCTION create_default_categories(p_household_id UUID)
RETURNS VOID AS $$
BEGIN
  INSERT INTO categories (household_id, name, type, icon, color, is_default) VALUES
  -- Despesas
  (p_household_id, 'Alimentação',   'expense', '🍔', '#f97316', TRUE),
  (p_household_id, 'Casa',          'expense', '🏠', '#84cc16', TRUE),
  (p_household_id, 'Transporte',    'expense', '🚗', '#3b82f6', TRUE),
  (p_household_id, 'Saúde',         'expense', '❤️', '#ef4444', TRUE),
  (p_household_id, 'Lazer',         'expense', '🎮', '#a855f7', TRUE),
  (p_household_id, 'Compras',       'expense', '🛍️', '#ec4899', TRUE),
  (p_household_id, 'Educação',      'expense', '📚', '#06b6d4', TRUE),
  (p_household_id, 'Vestuário',     'expense', '👕', '#f59e0b', TRUE),
  (p_household_id, 'Serviços',      'expense', '💼', '#64748b', TRUE),
  (p_household_id, 'Viagem',        'expense', '✈️', '#0ea5e9', TRUE),
  (p_household_id, 'Pets',          'expense', '🐾', '#78716c', TRUE),
  (p_household_id, 'Outros',        'expense', '📦', '#6b7280', TRUE),
  -- Receitas
  (p_household_id, 'Salário',       'income',  '💰', '#22c55e', TRUE),
  (p_household_id, 'Freelance',     'income',  '💻', '#10b981', TRUE),
  (p_household_id, 'Investimentos', 'income',  '📈', '#06b6d4', TRUE),
  (p_household_id, 'Presente',      'income',  '🎁', '#f59e0b', TRUE),
  (p_household_id, 'Outros',        'income',  '💵', '#6b7280', TRUE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para criar categorias padrão quando household é criado
-- (Chamado via RPC do frontend após criar o household)
