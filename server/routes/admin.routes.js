/**
 * Balaji Mobile - Admin Back-Office Routes
 */

const express = require('express');
const bcrypt = require('bcryptjs');
const dbLayer = require('../../db/database');
const { requireAdminAuth } = require('../middlewares/auth');

const router = express.Router();

// 1. Admin Login View
router.get('/login', (req, res) => {
  if (req.session && req.session.user && req.session.user.role === 'admin') {
    return res.redirect('/admin/enquiries');
  }

  res.render('admin/login', {
    pageTitle: 'Admin Login | Balaji Mobile',
    error: req.query.error || null,
    layout: false // Standalone clean login page
  });
});

// 2. Admin Login Action
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.render('admin/login', {
      pageTitle: 'Admin Login | Balaji Mobile',
      error: 'Please enter both username and password.',
      layout: false
    });
  }

  const user = dbLayer.findUserByUsername(username.trim());
  if (!user) {
    return res.render('admin/login', {
      pageTitle: 'Admin Login | Balaji Mobile',
      error: 'Invalid username or password.',
      layout: false
    });
  }

  const isMatch = bcrypt.compareSync(password, user.password_hash);
  if (!isMatch) {
    return res.render('admin/login', {
      pageTitle: 'Admin Login | Balaji Mobile',
      error: 'Invalid username or password.',
      layout: false
    });
  }

  // Session set
  req.session.user = {
    id: user.id,
    username: user.username,
    fullName: user.full_name,
    role: user.role
  };

  const returnTo = req.session.returnTo || '/admin/enquiries';
  delete req.session.returnTo;
  return res.redirect(returnTo);
});

// 3. Admin Logout
router.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/admin/login');
  });
});

// 4. Admin Enquiries List Dashboard (Protected)
router.get('/enquiries', requireAdminAuth, (req, res) => {
  const { type = 'all', status = 'all', search = '' } = req.query;

  const enquiries = dbLayer.getEnquiries({ type, status, search, limit: 100 });
  const stats = dbLayer.getStats();

  res.render('admin/enquiries', {
    pageTitle: 'Customer Enquiries & Leads | Balaji Mobile Admin',
    adminUser: req.session.user,
    enquiries,
    stats,
    filters: { type, status, search },
    layout: false // Standalone administrative console layout
  });
});

// 5. Single Enquiry Details API (Protected)
router.get('/api/enquiries/:reference', requireAdminAuth, (req, res) => {
  const { reference } = req.params;
  const enquiry = dbLayer.getEnquiryByRef(reference);
  if (!enquiry) {
    return res.status(404).json({ success: false, message: 'Enquiry not found' });
  }

  const activity = dbLayer.getEnquiryActivity(reference);
  return res.json({ success: true, enquiry, activity });
});

// 6. Update Status Action API (Protected)
router.post('/api/enquiries/:reference/status', requireAdminAuth, (req, res) => {
  const { reference } = req.params;
  const { status, notes } = req.body;

  const validStatuses = ['new', 'contacted', 'in_discussion', 'converted', 'lost'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status value' });
  }

  const updated = dbLayer.updateEnquiryStatus(
    reference,
    status,
    notes,
    req.session.user.fullName || req.session.user.username
  );

  if (!updated) {
    return res.status(404).json({ success: false, message: 'Enquiry not found' });
  }

  return res.json({
    success: true,
    message: `Status updated to ${status.toUpperCase()}`,
    enquiry: updated
  });
});

// ============================================================================
// Phase 4: Admin B2B Retailer & Bill Transaction Management
// ============================================================================

// 7. Manage Retailers View
router.get('/retailers', requireAdminAuth, (req, res) => {
  const retailers = dbLayer.getAllRetailers();
  const b2bStats = dbLayer.getAdminPortalStats();

  res.render('admin/retailers', {
    pageTitle: 'Retailer & Merchant Management | Balaji Admin',
    adminUser: req.session.user,
    retailers,
    b2bStats,
    layout: false
  });
});

// 8. Adjust Retailer Wallet Balance API
router.post('/api/retailers/:id/wallet-adjust', requireAdminAuth, (req, res) => {
  try {
    const retailerId = parseInt(req.params.id, 10);
    const { type, amount, reason } = req.body;

    if (!['credit', 'debit'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Invalid adjustment type.' });
    }

    const cleanAmount = parseFloat(amount);
    if (isNaN(cleanAmount) || cleanAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid adjustment amount.' });
    }

    const updatedRetailer = dbLayer.adjustRetailerWallet(retailerId, {
      type,
      amount: cleanAmount,
      reason,
      adminUser: req.session.user.fullName || req.session.user.username
    });

    return res.json({
      success: true,
      message: `Successfully ${type === 'credit' ? 'credited' : 'debited'} ₹${cleanAmount.toFixed(2)}. New balance: ₹${updatedRetailer.wallet_balance.toFixed(2)}`,
      walletBalance: updatedRetailer.wallet_balance
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message || 'Failed to adjust wallet.' });
  }
});

// 9. Manage Bill Payment Transactions Queue View
router.get('/transactions', requireAdminAuth, (req, res) => {
  const { status = 'all', category = 'all', search = '' } = req.query;
  const transactions = dbLayer.getBillTransactions({ status, category, search, limit: 100 });
  const b2bStats = dbLayer.getAdminPortalStats();

  res.render('admin/transactions', {
    pageTitle: 'B2B Bill Transactions Queue | Balaji Admin',
    adminUser: req.session.user,
    transactions,
    b2bStats,
    filters: { status, category, search },
    layout: false
  });
});

// 10. Single Transaction Detail for Admin Modal
router.get('/api/transactions/:reference', requireAdminAuth, (req, res) => {
  const { reference } = req.params;
  const txn = dbLayer.getBillTransactionByReference(reference);
  if (!txn) {
    return res.status(404).json({ success: false, message: 'Transaction not found' });
  }
  return res.json({ success: true, transaction: txn });
});

// 11. Process Bill Transaction API (Approve / Reject / Process)
router.post('/api/transactions/:reference/process', requireAdminAuth, (req, res) => {
  try {
    const { reference } = req.params;
    const { status, receiptRef, receiptFile, adminNotes } = req.body;

    const allowed = ['pending', 'processing', 'successful', 'failed'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const updatedTxn = dbLayer.processBillTransaction(reference, {
      status,
      receiptRef,
      receiptFile,
      adminNotes,
      processedBy: req.session.user.fullName || req.session.user.username
    });

    return res.json({
      success: true,
      message: `Transaction ${reference} marked as ${status.toUpperCase()}!`,
      transaction: updatedTxn
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message || 'Failed to process transaction.' });
  }
});

// 12. Commission Settings View
router.get('/commissions', requireAdminAuth, (req, res) => {
  const commissions = dbLayer.getCommissionSettings();

  res.render('admin/commissions', {
    pageTitle: 'Commission Structure Configuration | Balaji Admin',
    adminUser: req.session.user,
    commissions,
    layout: false
  });
});

// 13. Update Commission Setting API
router.post('/api/commissions/:category', requireAdminAuth, (req, res) => {
  try {
    const { category } = req.params;
    const { commissionType, commissionValue, isActive } = req.body;

    const cleanVal = parseFloat(commissionValue);
    if (isNaN(cleanVal) || cleanVal < 0) {
      return res.status(400).json({ success: false, message: 'Invalid commission value' });
    }

    const updated = dbLayer.updateCommissionSetting(category, {
      commissionType,
      commissionValue: cleanVal,
      isActive: isActive !== undefined ? parseInt(isActive, 10) : 1
    });

    return res.json({
      success: true,
      message: `Commission configuration for ${category} updated.`,
      setting: updated
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message || 'Failed to update commission.' });
  }
});

// 14. Admin All Transactions Export CSV
router.get('/api/export-transactions', requireAdminAuth, (req, res) => {
  const transactions = dbLayer.getBillTransactions({ limit: 5000 });

  const headers = ['Reference', 'Retailer Business', 'Retailer Phone', 'Date', 'Category', 'Provider', 'Consumer No', 'Customer Name', 'Customer Phone', 'Bill Amount', 'Commission', 'Status', 'Operator Receipt', 'Processed By', 'Processed At'];
  const rows = transactions.map(t => [
    `"${t.reference}"`,
    `"${t.business_name}"`,
    `"${t.retailer_phone}"`,
    `"${t.created_at}"`,
    `"${t.service_category}"`,
    `"${t.service_provider}"`,
    `"${t.consumer_number}"`,
    `"${t.customer_name}"`,
    `"${t.customer_phone}"`,
    t.bill_amount.toFixed(2),
    t.commission_amount.toFixed(2),
    `"${t.status}"`,
    `"${t.receipt_ref || ''}"`,
    `"${t.processed_by || ''}"`,
    `"${t.processed_at || ''}"`
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename=balaji-all-transactions-${Date.now()}.csv`);
  return res.send(csvContent);
});

// 15. Admin Gift Card Balance Software & Audit Desk
router.get('/gift-cards', requireAdminAuth, (req, res) => {
  const stats = dbLayer.getGiftCardStats();
  const enquiries = dbLayer.getGiftCardEnquiries({ limit: 100 });
  const batches = dbLayer.getGiftCardBatches({ limit: 50 });

  res.render('admin/gift-cards', {
    pageTitle: 'Gift Card Balance Enquiries & Batch Logs | Balaji Admin',
    adminUser: req.session.user,
    stats,
    enquiries,
    batches,
    layout: false
  });
});

module.exports = router;
