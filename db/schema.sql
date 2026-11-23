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
