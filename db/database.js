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
  }
};

module.exports = dbLayer;
