/**
 * Balaji Mobile - SQLite Database Layer
 * Built with Node.js 22 Native DatabaseSync (node:sqlite)
 */

const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = process.env.DATABASE_PATH || path.join(DATA_DIR, 'balaji.sqlite');
const db = new DatabaseSync(DB_PATH);

// Enable WAL mode & foreign keys
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA busy_timeout = 5000;');

// Execute Schema
const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
db.exec(schemaSql);

// Auto-seed Default Admin if none exists
(function seedDefaultAdmin() {
  const row = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!row) {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync('Admin@Balaji2026', salt);
    db.prepare(`
      INSERT INTO users (username, password_hash, role, full_name)
      VALUES (?, ?, ?, ?)
    `).run('admin', hash, 'admin', 'Balaji Store Manager');
    console.log('[DB] Seeded default administrator: admin / Admin@Balaji2026');
  }
})();

// Auto-seed Default Retailer and Commission Settings for Phase 4
(function seedPhase4B2B() {
  // 1. Commission Settings
  const defaultCommissions = [
    { category: 'electricity', name: 'Electricity Bill', type: 'percentage', value: 0.50 },
    { category: 'water', name: 'Water Bill', type: 'percentage', value: 0.50 },
    { category: 'gas', name: 'Piped Gas / LPG', type: 'percentage', value: 0.50 },
    { category: 'mobile_recharge', name: 'Mobile Prepaid / Postpaid', type: 'percentage', value: 1.50 },
    { category: 'dth', name: 'DTH Recharge', type: 'percentage', value: 1.50 },
    { category: 'insurance', name: 'Insurance Premium', type: 'percentage', value: 0.75 },
    { category: 'fastag', name: 'FASTag Recharge', type: 'percentage', value: 0.30 },
    { category: 'broadband', name: 'Broadband / Landline', type: 'percentage', value: 0.60 }
  ];

  for (const item of defaultCommissions) {
    const existing = db.prepare('SELECT id FROM commission_settings WHERE service_category = ?').get(item.category);
    if (!existing) {
      db.prepare(`
        INSERT INTO commission_settings (service_category, category_name, commission_type, commission_value)
        VALUES (?, ?, ?, ?)
      `).run(item.category, item.name, item.type, item.value);
    }
  }

  // 2. Default Retailer
  const userRow = db.prepare('SELECT id FROM users WHERE username = ?').get('retailer1');
  if (!userRow) {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync('Retailer@Balaji2026', salt);
    db.prepare(`
      INSERT INTO users (username, password_hash, role, full_name)
      VALUES (?, ?, 'retailer', ?)
    `).run('retailer1', hash, 'Harpreet Singh (Maur Point)');

    const newUser = db.prepare('SELECT id FROM users WHERE username = ?').get('retailer1');
    db.prepare(`
      INSERT INTO retailers (user_id, business_name, owner_name, phone, email, wallet_balance, status)
      VALUES (?, ?, ?, ?, ?, ?, 'active')
    `).run(newUser.id, 'Maur Telecom & Pay Point', 'Harpreet Singh', '9417024178', 'retailer1@balajimobile.local', 15000.00);

    // Initial Ledger top-up record
    const retailer = db.prepare('SELECT id FROM retailers WHERE user_id = ?').get(newUser.id);
    db.prepare(`
      INSERT INTO wallet_transactions (retailer_id, type, amount, balance_before, balance_after, action_type, reference_id, description, created_by)
      VALUES (?, 'credit', ?, 0.00, ?, 'admin_topup', 'BM-INIT-1001', 'Initial merchant virtual wallet balance', 'System')
    `).run(retailer.id, 15000.00, 15000.00);

    console.log('[DB] Seeded default retailer: retailer1 / Retailer@Balaji2026 (Wallet: Rs 15,000)');
  }
})();

// Auto-seed Sample Gift Cards for Phase 5 Tool Verification
(function seedPhase5GiftCards() {
  const sampleCards = [
    { brand: 'Amazon', card: 'AMZN-8832-1094-7721', pin: '4821', initBal: 2500, currBal: 2500, status: 'active', exp: '2027-12-31' },
    { brand: 'Flipkart', card: 'FLPK-4421-9982-1049', pin: '9921', initBal: 1000, currBal: 1000, status: 'active', exp: '2027-06-30' },
    { brand: 'Myntra', card: 'MYNT-1123-5564-8890', pin: '1234', initBal: 500, currBal: 500, status: 'active', exp: '2027-08-15' },
    { brand: 'Croma', card: 'CRMA-7712-4439-0012', pin: '5566', initBal: 5000, currBal: 5000, status: 'active', exp: '2028-01-01' },
    { brand: 'Swiggy', card: 'SWGY-3321-7788-9944', pin: '7788', initBal: 750, currBal: 0, status: 'redeemed', exp: '2027-10-10' },
    { brand: 'Zomato', card: 'ZMTO-9988-1122-3344', pin: '1122', initBal: 250, currBal: 250, status: 'expired', exp: '2024-01-01' },
    { brand: 'BookMyShow', card: 'BMSH-5544-2211-6677', pin: '3344', initBal: 1500, currBal: 1500, status: 'active', exp: '2027-11-20' },
    { brand: 'MakeMyTrip', card: 'MMTR-8811-9922-4455', pin: '6677', initBal: 10000, currBal: 10000, status: 'active', exp: '2028-05-15' }
  ];

  for (const c of sampleCards) {
    const existing = db.prepare('SELECT id FROM gift_card_registry WHERE card_number = ?').get(c.card);
    if (!existing) {
      db.prepare(`
        INSERT INTO gift_card_registry (brand, card_number, pin_code, initial_balance, current_balance, status, expiry_date)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(c.brand, c.card, c.pin, c.initBal, c.currBal, c.status, c.exp);
    } else {
      db.prepare(`
        UPDATE gift_card_registry
        SET pin_code = ?, current_balance = ?, status = ?, expiry_date = ?
        WHERE card_number = ?
      `).run(c.pin, c.currBal, c.status, c.exp, c.card);
    }
  }
})();

// Reference generator: BM-{TYPE}-{YEAR}-{NNNN}
function getNextReference(type) {
  const prefixMap = {
    mobile: 'BM-MOB',
    utility: 'BM-UTL',
    voucher: 'BM-GC',
    general: 'BM-GEN'
  };
  const prefix = prefixMap[type] || 'BM-REQ';
  const year = new Date().getFullYear();
  const searchPrefix = `${prefix}-${year}-`;

  const row = db.prepare(`
    SELECT reference FROM enquiries
    WHERE reference LIKE ?
    ORDER BY id DESC LIMIT 1
  `).get(`${searchPrefix}%`);

  let nextNum = 1001;
  if (row && row.reference) {
    const parts = row.reference.split('-');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) {
      nextNum = lastNum + 1;
    }
  }

  return `${prefix}-${year}-${nextNum}`;
}

// Bill Transaction Reference generator: BM-TXN-{YEAR}-{NNNN}
function getNextTransactionReference() {
  const year = new Date().getFullYear();
  const searchPrefix = `BM-TXN-${year}-`;
  const row = db.prepare(`
    SELECT reference FROM bill_transactions
    WHERE reference LIKE ?
    ORDER BY id DESC LIMIT 1
  `).get(`${searchPrefix}%`);

  let nextNum = 1001;
  if (row && row.reference) {
    const parts = row.reference.split('-');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) {
      nextNum = lastNum + 1;
    }
  }

  return `BM-TXN-${year}-${nextNum}`;
}

// Gift Card Enquiry Reference: BM-GCB-{YEAR}-{NNNN}
function getNextGiftCardEnquiryReference() {
  const year = new Date().getFullYear();
  const searchPrefix = `BM-GCB-${year}-`;
  const row = db.prepare(`
    SELECT reference FROM gift_card_enquiries
    WHERE reference LIKE ?
    ORDER BY id DESC LIMIT 1
  `).get(`${searchPrefix}%`);

  let nextNum = 1001;
  if (row && row.reference) {
    const parts = row.reference.split('-');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) nextNum = lastNum + 1;
  }
  return `BM-GCB-${year}-${nextNum}`;
}

// Gift Card Batch Reference: BM-BATCH-{YEAR}-{NNNN}
function getNextBatchReference() {
  const year = new Date().getFullYear();
  const searchPrefix = `BM-BATCH-${year}-`;
  const row = db.prepare(`
    SELECT batch_id FROM gift_card_batches
    WHERE batch_id LIKE ?
    ORDER BY id DESC LIMIT 1
  `).get(`${searchPrefix}%`);

  let nextNum = 1001;
  if (row && row.batch_id) {
    const parts = row.batch_id.split('-');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) nextNum = lastNum + 1;
  }
  return `BM-BATCH-${year}-${nextNum}`;
}

// Data Access Methods
const dbLayer = {
  db,

  // Create new customer lead
  createEnquiry(payload) {
    const reference = getNextReference(payload.type);
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO enquiries (
        reference, type, status, priority,
        customer_name, customer_phone, customer_email, delivery_preference,
        mobile_brand, mobile_model, mobile_variant, mobile_color,
        utility_service_id, utility_consumer_number,
        gift_card_brand, gift_card_quantity, gift_card_amount,
        message, admin_notes, email_status, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?, ?
      )
    `);

    stmt.run(
      reference,
      payload.type || 'general',
      'new',
      payload.priority || 'normal',
      payload.customerName.trim(),
      payload.customerPhone.trim(),
      payload.customerEmail || null,
      payload.deliveryPreference || 'store_pickup',
      payload.brand || null,
      payload.itemTitle || null,
      payload.variant || null,
      payload.color || null,
      payload.serviceId || null,
      payload.consumerNumber || null,
      payload.voucherBrand || null,
      parseInt(payload.quantity || 1, 10),
      payload.denomination ? parseFloat(payload.denomination) : null,
      payload.message || null,
      payload.adminNotes || null,
      'pending',
      now,
      now
    );

    // Record initial activity
    db.prepare(`
      INSERT INTO enquiry_activity (enquiry_ref, action, to_status, notes, by_user, created_at)
      VALUES (?, 'Created', 'new', 'Enquiry received via website form', 'Website Visitor', ?)
    `).run(reference, now);

    return db.prepare('SELECT * FROM enquiries WHERE reference = ?').get(reference);
  },

  // Get enquiries with filtering, search, and pagination
  getEnquiries({ type, status, search, limit = 50, offset = 0 } = {}) {
    let sql = 'SELECT * FROM enquiries WHERE 1=1';
    const params = [];

    if (type && type !== 'all') {
      sql += ' AND type = ?';
      params.push(type);
    }
    if (status && status !== 'all') {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (search && search.trim()) {
      sql += ' AND (reference LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ? OR mobile_model LIKE ?)';
      const s = `%${search.trim()}%`;
      params.push(s, s, s, s);
    }

    sql += ' ORDER BY id DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    return db.prepare(sql).all(...params);
  },

  // Get total statistics
  getStats() {
    const total = db.prepare('SELECT COUNT(*) as count FROM enquiries').get().count;
    const newCount = db.prepare("SELECT COUNT(*) as count FROM enquiries WHERE status = 'new'").get().count;
    const discussion = db.prepare("SELECT COUNT(*) as count FROM enquiries WHERE status = 'in_discussion'").get().count;
    const converted = db.prepare("SELECT COUNT(*) as count FROM enquiries WHERE status = 'converted'").get().count;
    return { total, newCount, discussion, converted };
  },

  // Get single enquiry by reference
  getEnquiryByRef(reference) {
    return db.prepare('SELECT * FROM enquiries WHERE reference = ?').get(reference);
  },

  // Get activity history for an enquiry
  getEnquiryActivity(reference) {
    return db.prepare('SELECT * FROM enquiry_activity WHERE enquiry_ref = ? ORDER BY id DESC').all(reference);
  },

  // Update enquiry status
  updateEnquiryStatus(reference, newStatus, notes, byUser = 'Admin') {
    const existing = db.prepare('SELECT status FROM enquiries WHERE reference = ?').get(reference);
    if (!existing) return null;

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE enquiries
      SET status = ?, admin_notes = COALESCE(?, admin_notes), updated_at = ?
      WHERE reference = ?
    `).run(newStatus, notes || null, now, reference);

    db.prepare(`
      INSERT INTO enquiry_activity (enquiry_ref, action, from_status, to_status, notes, by_user, created_at)
      VALUES (?, 'Status Change', ?, ?, ?, ?, ?)
    `).run(reference, existing.status, newStatus, notes || 'Status updated by admin', byUser, now);

    return db.prepare('SELECT * FROM enquiries WHERE reference = ?').get(reference);
  },

  // Update email delivery status
  updateEmailStatus(reference, status) {
    db.prepare('UPDATE enquiries SET email_status = ? WHERE reference = ?').run(status, reference);
  },

  // Find user by username
  findUserByUsername(username) {
    return db.prepare('SELECT * FROM users WHERE username = ? AND is_active = 1').get(username);
  },

  // =========================================================================
  // Phase 4: Retailer & Merchant B2B Methods
  // =========================================================================

  // Find retailer profile by user ID
  getRetailerByUserId(userId) {
    return db.prepare(`
      SELECT r.*, u.username, u.full_name as user_full_name
      FROM retailers r
      JOIN users u ON r.user_id = u.id
      WHERE r.user_id = ?
    `).get(userId);
  },

  // Find retailer profile by retailer ID
  getRetailerById(retailerId) {
    return db.prepare(`
      SELECT r.*, u.username, u.full_name as user_full_name
      FROM retailers r
      JOIN users u ON r.user_id = u.id
      WHERE r.id = ?
    `).get(retailerId);
  },

  // List all retailers
  getAllRetailers() {
    return db.prepare(`
      SELECT r.*, u.username
      FROM retailers r
      JOIN users u ON r.user_id = u.id
      ORDER BY r.id ASC
    `).all();
  },

  // Calculate pending held balance and effective balance
  getRetailerEffectiveBalance(retailerId) {
    const retailer = db.prepare('SELECT wallet_balance FROM retailers WHERE id = ?').get(retailerId);
    if (!retailer) return { walletBalance: 0, pendingHold: 0, effectiveBalance: 0 };

    const pendingRow = db.prepare(`
      SELECT COALESCE(SUM(bill_amount), 0) as pending_hold
      FROM bill_transactions
      WHERE retailer_id = ? AND status IN ('pending', 'processing')
    `).get(retailerId);

    const pendingHold = pendingRow ? pendingRow.pending_hold : 0;
    const effectiveBalance = Math.max(0, retailer.wallet_balance - pendingHold);

    return {
      walletBalance: retailer.wallet_balance,
      pendingHold,
      effectiveBalance
    };
  },

  // Lookup commission rate and compute commission amount
  calculateCommission(serviceCategory, billAmount) {
    const setting = db.prepare(`
      SELECT commission_type, commission_value
      FROM commission_settings
      WHERE service_category = ? AND is_active = 1
    `).get(serviceCategory);

    if (!setting) {
      return 0.00;
    }

    if (setting.commission_type === 'flat') {
      return parseFloat(setting.commission_value.toFixed(2));
    } else {
      const comm = (billAmount * setting.commission_value) / 100.0;
      return parseFloat(comm.toFixed(2));
    }
  },

  // Create Bill Transaction (Retailer submission)
  createBillTransaction(payload) {
    const retailer = db.prepare('SELECT id, wallet_balance, status FROM retailers WHERE id = ?').get(payload.retailerId);
    if (!retailer) {
      throw new Error('Retailer account not found');
    }
    if (retailer.status !== 'active') {
      throw new Error('Retailer account is inactive or suspended');
    }

    const { effectiveBalance } = this.getRetailerEffectiveBalance(payload.retailerId);
    const billAmount = parseFloat(payload.billAmount);

    if (isNaN(billAmount) || billAmount <= 0) {
      throw new Error('Invalid bill amount');
    }

    if (effectiveBalance < billAmount) {
      throw new Error(`Insufficient wallet balance. Available: ₹${effectiveBalance.toFixed(2)}, Required: ₹${billAmount.toFixed(2)}`);
    }

    const reference = getNextTransactionReference();
    const commissionAmount = this.calculateCommission(payload.serviceCategory, billAmount);
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO bill_transactions (
        reference, retailer_id, service_category, service_provider,
        consumer_number, customer_name, customer_phone,
        bill_amount, commission_amount, status, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, 'pending', ?, ?
      )
    `).run(
      reference,
      payload.retailerId,
      payload.serviceCategory,
      payload.serviceProvider,
      payload.consumerNumber,
      payload.customerName,
      payload.customerPhone,
      billAmount,
      commissionAmount,
      now,
      now
    );

    return db.prepare('SELECT * FROM bill_transactions WHERE reference = ?').get(reference);
  },

  // Process Bill Transaction (Admin action: update status, deduct balance on success, add commission, log ledger)
  processBillTransaction(reference, { status, receiptRef, receiptFile, adminNotes, processedBy = 'Admin' }) {
    const txn = db.prepare('SELECT * FROM bill_transactions WHERE reference = ?').get(reference);
    if (!txn) {
      throw new Error('Transaction not found');
    }

    if (txn.status === 'successful' || txn.status === 'failed') {
      throw new Error(`Transaction is already finalized with status: ${txn.status}`);
    }

    const now = new Date().toISOString();
    const retailer = db.prepare('SELECT id, wallet_balance FROM retailers WHERE id = ?').get(txn.retailer_id);

    if (status === 'successful') {
      if (retailer.wallet_balance < txn.bill_amount) {
        throw new Error('Retailer wallet balance insufficient to settle this bill');
      }

      // 1. Deduct bill amount
      const balBeforeDeduction = retailer.wallet_balance;
      const balAfterDeduction = parseFloat((balBeforeDeduction - txn.bill_amount).toFixed(2));

      db.prepare('UPDATE retailers SET wallet_balance = ?, updated_at = ? WHERE id = ?')
        .run(balAfterDeduction, now, retailer.id);

      db.prepare(`
        INSERT INTO wallet_transactions (
          retailer_id, type, amount, balance_before, balance_after,
          action_type, reference_id, description, created_by, created_at
        ) VALUES (?, 'debit', ?, ?, ?, 'bill_deduction', ?, ?, ?, ?)
      `).run(
        retailer.id,
        txn.bill_amount,
        balBeforeDeduction,
        balAfterDeduction,
        txn.reference,
        `Bill payment: ${txn.service_category} - ${txn.consumer_number} (${txn.customer_name})`,
        processedBy,
        now
      );

      // 2. Credit commission if > 0
      let finalBalance = balAfterDeduction;
      if (txn.commission_amount > 0) {
        finalBalance = parseFloat((balAfterDeduction + txn.commission_amount).toFixed(2));
        db.prepare('UPDATE retailers SET wallet_balance = ?, updated_at = ? WHERE id = ?')
          .run(finalBalance, now, retailer.id);

        db.prepare(`
          INSERT INTO wallet_transactions (
            retailer_id, type, amount, balance_before, balance_after,
            action_type, reference_id, description, created_by, created_at
          ) VALUES (?, 'credit', ?, ?, ?, 'commission_payout', ?, ?, ?, ?)
        `).run(
          retailer.id,
          txn.commission_amount,
          balAfterDeduction,
          finalBalance,
          txn.reference,
          `Commission earned: ${txn.service_category} (${txn.reference})`,
          processedBy,
          now
        );
      }
    }

    // Update bill_transactions row
    db.prepare(`
      UPDATE bill_transactions
      SET status = ?, receipt_ref = COALESCE(?, receipt_ref),
          receipt_file = COALESCE(?, receipt_file),
          admin_notes = COALESCE(?, admin_notes),
          processed_by = ?, processed_at = ?, updated_at = ?
      WHERE reference = ?
    `).run(
      status,
      receiptRef || null,
      receiptFile || null,
      adminNotes || null,
      processedBy,
      now,
      now,
      reference
    );

    return db.prepare('SELECT * FROM bill_transactions WHERE reference = ?').get(reference);
  },

  // Manual Admin Top-up or Debit Adjustment
  adjustRetailerWallet(retailerId, { type, amount, reason, adminUser = 'Admin' }) {
    const retailer = db.prepare('SELECT * FROM retailers WHERE id = ?').get(retailerId);
    if (!retailer) throw new Error('Retailer not found');

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) throw new Error('Invalid amount');

    const balBefore = retailer.wallet_balance;
    let balAfter = balBefore;
    const actionType = type === 'credit' ? 'admin_topup' : 'admin_debit';

    if (type === 'credit') {
      balAfter = parseFloat((balBefore + numAmount).toFixed(2));
    } else {
      if (balBefore < numAmount) throw new Error('Cannot debit more than current balance');
      balAfter = parseFloat((balBefore - numAmount).toFixed(2));
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE retailers SET wallet_balance = ?, updated_at = ? WHERE id = ?')
      .run(balAfter, now, retailerId);

    const refId = `ADJ-${Date.now()}`;
    db.prepare(`
      INSERT INTO wallet_transactions (
        retailer_id, type, amount, balance_before, balance_after,
        action_type, reference_id, description, created_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      retailerId,
      type,
      numAmount,
      balBefore,
      balAfter,
      actionType,
      refId,
      reason || `Manual balance adjustment by ${adminUser}`,
      adminUser,
      now
    );

    return db.prepare('SELECT * FROM retailers WHERE id = ?').get(retailerId);
  },

  // Query Bill Transactions with filters
  getBillTransactions({ retailerId = null, status = null, category = null, limit = 50, offset = 0, search = null } = {}) {
    let sql = `
      SELECT t.*, r.business_name, r.owner_name, r.phone as retailer_phone
      FROM bill_transactions t
      JOIN retailers r ON t.retailer_id = r.id
      WHERE 1=1
    `;
    const params = [];

    if (retailerId) {
      sql += ' AND t.retailer_id = ?';
      params.push(retailerId);
    }
    if (status && status !== 'all') {
      sql += ' AND t.status = ?';
      params.push(status);
    }
    if (category && category !== 'all') {
      sql += ' AND t.service_category = ?';
      params.push(category);
    }
    if (search) {
      sql += ` AND (
        t.reference LIKE ? OR
        t.consumer_number LIKE ? OR
        t.customer_name LIKE ? OR
        t.customer_phone LIKE ? OR
        r.business_name LIKE ?
      )`;
      const wild = `%${search}%`;
      params.push(wild, wild, wild, wild, wild);
    }

    sql += ' ORDER BY t.id DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    return db.prepare(sql).all(...params);
  },

  // Get single transaction by reference
  getBillTransactionByReference(reference) {
    return db.prepare(`
      SELECT t.*, r.business_name, r.owner_name, r.phone as retailer_phone
      FROM bill_transactions t
      JOIN retailers r ON t.retailer_id = r.id
      WHERE t.reference = ?
    `).get(reference);
  },

  // Get Wallet Ledger history
  getWalletLedger({ retailerId = null, limit = 100, offset = 0 } = {}) {
    let sql = `
      SELECT w.*, r.business_name
      FROM wallet_transactions w
      JOIN retailers r ON w.retailer_id = r.id
    `;
    const params = [];
    if (retailerId) {
      sql += ' WHERE w.retailer_id = ?';
      params.push(retailerId);
    }
    sql += ' ORDER BY w.id DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    return db.prepare(sql).all(...params);
  },

  // Commission settings
  getCommissionSettings() {
    return db.prepare('SELECT * FROM commission_settings ORDER BY id ASC').all();
  },

  updateCommissionSetting(category, { commissionType, commissionValue, isActive }) {
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE commission_settings
      SET commission_type = COALESCE(?, commission_type),
          commission_value = COALESCE(?, commission_value),
          is_active = COALESCE(?, is_active),
          updated_at = ?
      WHERE service_category = ?
    `).run(commissionType, commissionValue, isActive, now, category);

    return db.prepare('SELECT * FROM commission_settings WHERE service_category = ?').get(category);
  },

  // Dashboard Stats for Retailer
  getPortalStats(retailerId) {
    const balanceInfo = this.getRetailerEffectiveBalance(retailerId);

    const totalTxns = db.prepare('SELECT COUNT(*) as count FROM bill_transactions WHERE retailer_id = ?').get(retailerId).count;
    const successTxns = db.prepare("SELECT COUNT(*) as count FROM bill_transactions WHERE retailer_id = ? AND status = 'successful'").get(retailerId).count;
    const pendingTxns = db.prepare("SELECT COUNT(*) as count FROM bill_transactions WHERE retailer_id = ? AND status IN ('pending', 'processing')").get(retailerId).count;

    const volumeRow = db.prepare("SELECT COALESCE(SUM(bill_amount), 0) as total FROM bill_transactions WHERE retailer_id = ? AND status = 'successful'").get(retailerId);
    const commRow = db.prepare("SELECT COALESCE(SUM(commission_amount), 0) as total FROM bill_transactions WHERE retailer_id = ? AND status = 'successful'").get(retailerId);

    return {
      walletBalance: balanceInfo.walletBalance,
      pendingHold: balanceInfo.pendingHold,
      effectiveBalance: balanceInfo.effectiveBalance,
      totalTxns,
      successTxns,
      pendingTxns,
      totalVolume: volumeRow.total,
      totalCommission: commRow.total
    };
  },

  // Dashboard Stats for Admin B2B Overview
  getAdminPortalStats() {
    const totalRetailers = db.prepare('SELECT COUNT(*) as count FROM retailers').get().count;
    const totalWalletBalance = db.prepare('SELECT COALESCE(SUM(wallet_balance), 0) as total FROM retailers').get().total;
    const totalPendingTxns = db.prepare("SELECT COUNT(*) as count FROM bill_transactions WHERE status IN ('pending', 'processing')").get().count;
    const totalProcessedVolume = db.prepare("SELECT COALESCE(SUM(bill_amount), 0) as total FROM bill_transactions WHERE status = 'successful'").get().total;

    return {
      totalRetailers,
      totalWalletBalance,
      totalPendingTxns,
      totalProcessedVolume
    };
  },

  // =========================================================================
  // Phase 5: Gift Card Balance Software / Tool Methods
  // =========================================================================

  // Single Card Balance & Validity Check
  verifySingleGiftCard({ brand, cardNumber, pinCode, queriedBy = 'Public', batchId = null }) {
    if (!cardNumber || !pinCode) {
      throw new Error('Card Number and PIN Code are required.');
    }

    const cleanCard = cardNumber.toString().trim().toUpperCase();
    const cleanPin = pinCode.toString().trim();
    const ref = getNextGiftCardEnquiryReference();
    const now = new Date().toISOString();

    // Mask card number: show first 4 and last 4 (e.g. AMZN-••••-••••-7721)
    const digitsOnly = cleanCard.replace(/[^A-Z0-9]/g, '');
    let masked = cleanCard;
    if (digitsOnly.length >= 8) {
      const start = digitsOnly.slice(0, 4);
      const end = digitsOnly.slice(-4);
      masked = `${start}-••••-••••-${end}`;
    } else {
      masked = `••••-${digitsOnly.slice(-4)}`;
    }

    // Try finding exact or normalized match in registry
    let cardRow = db.prepare('SELECT * FROM gift_card_registry WHERE card_number = ?').get(cleanCard);
    if (!cardRow) {
      const allRows = db.prepare('SELECT * FROM gift_card_registry').all();
      cardRow = allRows.find(r => r.card_number.replace(/[^A-Z0-9]/g, '') === digitsOnly);
    }

    let status = 'not_found';
    let balance = 0.00;
    let expiry = null;

    if (!cardRow) {
      status = 'not_found';
    } else if (cardRow.pin_code !== cleanPin) {
      status = 'invalid_pin';
      expiry = cardRow.expiry_date;
    } else if (new Date(cardRow.expiry_date) < new Date()) {
      status = 'expired';
      balance = cardRow.current_balance;
      expiry = cardRow.expiry_date;
    } else if (cardRow.status === 'blocked') {
      status = 'blocked';
      balance = cardRow.current_balance;
      expiry = cardRow.expiry_date;
    } else if (cardRow.status === 'redeemed' || cardRow.current_balance <= 0) {
      status = 'zero_balance';
      balance = 0.00;
      expiry = cardRow.expiry_date;
    } else {
      status = 'valid';
      balance = cardRow.current_balance;
      expiry = cardRow.expiry_date;
    }

    const targetBrand = brand || (cardRow ? cardRow.brand : 'Brand Voucher');

    // Save audit enquiry
    db.prepare(`
      INSERT INTO gift_card_enquiries (
        reference, brand, card_number_masked, card_number_hash, queried_balance,
        card_status, expiry_date, batch_id, queried_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      ref,
      targetBrand,
      masked,
      digitsOnly,
      balance,
      status,
      expiry,
      batchId,
      queriedBy,
      now
    );

    return {
      reference: ref,
      brand: targetBrand,
      cardNumberMasked: masked,
      balance,
      status,
      expiryDate: expiry,
      queriedBy,
      verifiedAt: now
    };
  },

  // Bulk Gift Cards Verification (Batch CSV / Excel processing)
  verifyBulkGiftCards({ items, fileName = 'bulk_upload.csv', queriedBy = 'Public' }) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('No gift card records provided for bulk verification.');
    }

    const batchId = getNextBatchReference();
    const results = [];
    let validCount = 0;
    let invalidCount = 0;
    let totalValue = 0;

    for (const item of items) {
      const res = this.verifySingleGiftCard({
        brand: item.brand,
        cardNumber: item.cardNumber || item.card,
        pinCode: item.pinCode || item.pin,
        queriedBy,
        batchId
      });
      results.push(res);
      if (res.status === 'valid') {
        validCount++;
        totalValue += res.balance;
      } else {
        invalidCount++;
      }
    }

    totalValue = parseFloat(totalValue.toFixed(2));
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO gift_card_batches (
        batch_id, file_name, total_cards, valid_cards,
        invalid_cards, total_value, created_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      batchId,
      fileName,
      items.length,
      validCount,
      invalidCount,
      totalValue,
      queriedBy,
      now
    );

    return {
      batchId,
      fileName,
      totalCards: items.length,
      validCards: validCount,
      invalidCards: invalidCount,
      totalValue,
      results,
      createdAt: now
    };
  },

  // Query Gift Card Enquiries
  getGiftCardEnquiries({ limit = 50, offset = 0, brand = null, status = null, search = null } = {}) {
    let sql = 'SELECT * FROM gift_card_enquiries WHERE 1=1';
    const params = [];

    if (brand && brand !== 'all') {
      sql += ' AND brand = ?';
      params.push(brand);
    }
    if (status && status !== 'all') {
      sql += ' AND card_status = ?';
      params.push(status);
    }
    if (search) {
      sql += ' AND (reference LIKE ? OR card_number_masked LIKE ? OR batch_id LIKE ?)';
      const wild = `%${search}%`;
      params.push(wild, wild, wild);
    }

    sql += ' ORDER BY id DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    return db.prepare(sql).all(...params);
  },

  // Query Gift Card Batches
  getGiftCardBatches({ limit = 50, offset = 0 } = {}) {
    return db.prepare('SELECT * FROM gift_card_batches ORDER BY id DESC LIMIT ? OFFSET ?').all(limit, offset);
  },

  // Get Batch by ID
  getGiftCardBatchById(batchId) {
    return db.prepare('SELECT * FROM gift_card_batches WHERE batch_id = ?').get(batchId);
  },

  // Get Items for a Batch
  getGiftCardBatchItems(batchId) {
    return db.prepare('SELECT * FROM gift_card_enquiries WHERE batch_id = ? ORDER BY id ASC').all(batchId);
  },

  // Gift Card System Stats for Admin
  getGiftCardStats() {
    const totalEnquiries = db.prepare('SELECT COUNT(*) as count FROM gift_card_enquiries').get().count;
    const totalBatches = db.prepare('SELECT COUNT(*) as count FROM gift_card_batches').get().count;
    const totalCardsInRegistry = db.prepare('SELECT COUNT(*) as count FROM gift_card_registry').get().count;
    const totalActiveValue = db.prepare("SELECT COALESCE(SUM(current_balance), 0) as total FROM gift_card_registry WHERE status = 'active'").get().total;

    return {
      totalEnquiries,
      totalBatches,
      totalCardsInRegistry,
      totalActiveValue
    };
  }
};

module.exports = dbLayer;
