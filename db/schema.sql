-- Balaji Mobile: Relational Database Schema (SQLite)

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  full_name TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT UNIQUE NOT NULL,
  type TEXT NOT NULL, -- 'mobile' | 'utility' | 'voucher' | 'general'
  status TEXT NOT NULL DEFAULT 'new', -- 'new' | 'contacted' | 'in_discussion' | 'converted' | 'lost'
  priority TEXT NOT NULL DEFAULT 'normal', -- 'low' | 'normal' | 'high' | 'urgent'
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  delivery_preference TEXT DEFAULT 'store_pickup',
  mobile_brand TEXT,
  mobile_model TEXT,
  mobile_variant TEXT,
  mobile_color TEXT,
  utility_service_id TEXT,
  utility_consumer_number TEXT,
  gift_card_brand TEXT,
  gift_card_quantity INTEGER DEFAULT 1,
  gift_card_amount REAL,
  message TEXT,
  admin_notes TEXT,
  email_status TEXT DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS enquiry_activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  enquiry_ref TEXT NOT NULL,
  action TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  notes TEXT,
  by_user TEXT NOT NULL DEFAULT 'System',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (enquiry_ref) REFERENCES enquiries(reference) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_enquiries_ref ON enquiries(reference);
CREATE INDEX IF NOT EXISTS idx_enquiries_type ON enquiries(type);
CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries(status);
CREATE INDEX IF NOT EXISTS idx_enquiries_created ON enquiries(created_at);
CREATE INDEX IF NOT EXISTS idx_activity_ref ON enquiry_activity(enquiry_ref);

-- ============================================================================
-- Phase 4: Retailer & Merchant Management Portal (B2B)
-- ============================================================================

CREATE TABLE IF NOT EXISTS retailers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER UNIQUE NOT NULL,
  business_name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  wallet_balance REAL NOT NULL DEFAULT 0.00,
  status TEXT NOT NULL DEFAULT 'active', -- 'active' | 'suspended'
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS commission_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_category TEXT UNIQUE NOT NULL,
  category_name TEXT NOT NULL,
  commission_type TEXT NOT NULL DEFAULT 'percentage', -- 'percentage' | 'flat'
  commission_value REAL NOT NULL DEFAULT 0.50,
  is_active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bill_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT UNIQUE NOT NULL, -- e.g. BM-TXN-2026-1001
  retailer_id INTEGER NOT NULL,
  service_category TEXT NOT NULL,
  service_provider TEXT NOT NULL,
  consumer_number TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  bill_amount REAL NOT NULL,
  commission_amount REAL NOT NULL DEFAULT 0.00,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'processing' | 'successful' | 'failed'
  receipt_ref TEXT,
  receipt_file TEXT,
  admin_notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at TEXT,
  processed_by TEXT,
  FOREIGN KEY (retailer_id) REFERENCES retailers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS wallet_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  retailer_id INTEGER NOT NULL,
  type TEXT NOT NULL, -- 'credit' | 'debit'
  amount REAL NOT NULL,
  balance_before REAL NOT NULL,
  balance_after REAL NOT NULL,
  action_type TEXT NOT NULL, -- 'bill_deduction' | 'commission_payout' | 'admin_topup' | 'admin_debit' | 'bill_refund'
  reference_id TEXT,
  description TEXT NOT NULL,
  created_by TEXT NOT NULL DEFAULT 'System',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (retailer_id) REFERENCES retailers(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_retailers_user ON retailers(user_id);
CREATE INDEX IF NOT EXISTS idx_bill_txn_ref ON bill_transactions(reference);
CREATE INDEX IF NOT EXISTS idx_bill_txn_retailer ON bill_transactions(retailer_id);
CREATE INDEX IF NOT EXISTS idx_bill_txn_status ON bill_transactions(status);
CREATE INDEX IF NOT EXISTS idx_bill_txn_created ON bill_transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_wallet_txn_retailer ON wallet_transactions(retailer_id);
CREATE INDEX IF NOT EXISTS idx_wallet_txn_created ON wallet_transactions(created_at);

-- ============================================================================
-- Phase 5: Gift Card Balance Software / Tool
-- ============================================================================

CREATE TABLE IF NOT EXISTS gift_card_registry (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brand TEXT NOT NULL,
  card_number TEXT UNIQUE NOT NULL,
  pin_code TEXT NOT NULL,
  initial_balance REAL NOT NULL,
  current_balance REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', -- 'active' | 'redeemed' | 'expired' | 'blocked'
  expiry_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS gift_card_enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT UNIQUE NOT NULL, -- e.g. BM-GCB-2026-1001
  brand TEXT NOT NULL,
  card_number_masked TEXT NOT NULL,
  card_number_hash TEXT,
  queried_balance REAL,
  card_status TEXT NOT NULL, -- 'valid' | 'invalid_pin' | 'not_found' | 'expired' | 'zero_balance' | 'blocked'
  expiry_date TEXT,
  batch_id TEXT,
  queried_by TEXT NOT NULL DEFAULT 'Public',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS gift_card_batches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id TEXT UNIQUE NOT NULL, -- e.g. BM-BATCH-2026-1001
  file_name TEXT NOT NULL,
  total_cards INTEGER NOT NULL DEFAULT 0,
  valid_cards INTEGER NOT NULL DEFAULT 0,
  invalid_cards INTEGER NOT NULL DEFAULT 0,
  total_value REAL NOT NULL DEFAULT 0.00,
  created_by TEXT NOT NULL DEFAULT 'Public',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_gift_card_num ON gift_card_registry(card_number);
CREATE INDEX IF NOT EXISTS idx_gift_card_brand ON gift_card_registry(brand);
CREATE INDEX IF NOT EXISTS idx_gc_enquiries_ref ON gift_card_enquiries(reference);
CREATE INDEX IF NOT EXISTS idx_gc_enquiries_batch ON gift_card_enquiries(batch_id);
CREATE INDEX IF NOT EXISTS idx_gc_batches_id ON gift_card_batches(batch_id);
