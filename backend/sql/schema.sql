-- ============================================================
-- COZY COFFEE — PostgreSQL Production Database Schema
-- Kompatibel dengan Supabase, Render PostgreSQL, dan Railway
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'kasir')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  price BIGINT NOT NULL CHECK (price >= 0),
  available BOOLEAN NOT NULL DEFAULT TRUE,
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);

CREATE TABLE IF NOT EXISTS ingredients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  stock NUMERIC(14, 3) NOT NULL DEFAULT 0 CHECK (stock >= 0),
  min_stock NUMERIC(14, 3) NOT NULL DEFAULT 0 CHECK (min_stock >= 0),
  unit TEXT NOT NULL CHECK (unit IN ('gram', 'kilogram', 'liter', 'ml', 'pcs')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS recipes (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  ingredient_id TEXT NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  amount NUMERIC(14, 3) NOT NULL CHECK (amount > 0),
  unit TEXT NOT NULL CHECK (unit IN ('gram', 'kilogram', 'liter', 'ml', 'pcs'))
);
CREATE INDEX IF NOT EXISTS idx_recipes_product ON recipes(product_id);
CREATE INDEX IF NOT EXISTS idx_recipes_ingredient ON recipes(ingredient_id);

CREATE TABLE IF NOT EXISTS stock_movements (
  id TEXT PRIMARY KEY,
  ingredient_id TEXT REFERENCES ingredients(id) ON DELETE SET NULL,
  ingredient_name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('masuk', 'keluar')),
  source TEXT NOT NULL DEFAULT 'manual',
  qty NUMERIC(14, 3) NOT NULL CHECK (qty > 0),
  unit TEXT NOT NULL,
  stock_before NUMERIC(14, 3) NOT NULL,
  stock_after NUMERIC(14, 3) NOT NULL,
  date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reference_no TEXT NOT NULL DEFAULT '',
  user_name TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_mov_date ON stock_movements(date DESC);
CREATE INDEX IF NOT EXISTS idx_mov_ingredient ON stock_movements(ingredient_id);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  invoice_no TEXT NOT NULL UNIQUE,
  -- Idempotency key mencegah transaksi ganda saat koneksi terputus lalu retry
  client_request_id TEXT UNIQUE,
  date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cashier_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  cashier_name TEXT NOT NULL,
  subtotal BIGINT NOT NULL CHECK (subtotal >= 0),
  discount_type TEXT NOT NULL DEFAULT 'nominal' CHECK (discount_type IN ('nominal', 'percent')),
  discount_value NUMERIC(14, 2) NOT NULL DEFAULT 0,
  discount_amount BIGINT NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  total BIGINT NOT NULL CHECK (total >= 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Tunai', 'QRIS')),
  cash_paid BIGINT NOT NULL CHECK (cash_paid >= 0),
  change_amount BIGINT NOT NULL DEFAULT 0 CHECK (change_amount >= 0),
  item_count INTEGER NOT NULL DEFAULT 0,
  product_summary TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Selesai',
  note TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(date DESC);
CREATE INDEX IF NOT EXISTS idx_tx_cashier ON transactions(cashier_id);

CREATE TABLE IF NOT EXISTS transaction_items (
  id TEXT PRIMARY KEY,
  transaction_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  invoice_no TEXT NOT NULL,
  date DATE NOT NULL,
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  category_id TEXT,
  unit_price BIGINT NOT NULL CHECK (unit_price >= 0),
  qty INTEGER NOT NULL CHECK (qty > 0),
  subtotal BIGINT NOT NULL CHECK (subtotal >= 0)
);
CREATE INDEX IF NOT EXISTS idx_txi_tx ON transaction_items(transaction_id);
CREATE INDEX IF NOT EXISTS idx_txi_date ON transaction_items(date DESC);

CREATE TABLE IF NOT EXISTS incomes (
  id TEXT PRIMARY KEY,
  transaction_id TEXT REFERENCES transactions(id) ON DELETE CASCADE,
  invoice_no TEXT NOT NULL,
  date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  product_summary TEXT NOT NULL DEFAULT '',
  total_qty INTEGER NOT NULL DEFAULT 0,
  amount BIGINT NOT NULL CHECK (amount >= 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Tunai', 'QRIS')),
  cashier_name TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_incomes_date ON incomes(date DESC);
CREATE INDEX IF NOT EXISTS idx_incomes_tx ON incomes(transaction_id);

CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  amount BIGINT NOT NULL CHECK (amount > 0),
  date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  note TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_cat ON expenses(category);

CREATE TABLE IF NOT EXISTS sync_logs (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL CHECK (action IN ('export', 'import')),
  scope TEXT NOT NULL,
  file_name TEXT NOT NULL,
  record_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Berhasil',
  user_name TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sync_date ON sync_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);
