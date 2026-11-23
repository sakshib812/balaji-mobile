/**
 * Balaji Mobile - Retailer & Merchant B2B Portal Routes
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const dbLayer = require('../../db/database');
const { requireRetailerAuth } = require('../middlewares/auth');

// 1. Retailer Login View
router.get('/login', (req, res) => {
  if (req.session && req.session.user && req.session.user.role === 'retailer') {
    return res.redirect('/portal/dashboard');
  }
  res.render('portal/login', {
    pageTitle: 'Retailer Portal Login',
    error: req.session.loginError || null
  });
  delete req.session.loginError;
});

// 2. Retailer Login Post
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    req.session.loginError = 'Please provide both username and password.';
    return res.redirect('/portal/login');
  }

  const user = dbLayer.findUserByUsername(username);
  if (!user || user.role !== 'retailer') {
    req.session.loginError = 'Invalid retailer credentials.';
    return res.redirect('/portal/login');
  }

  const isValid = bcrypt.compareSync(password, user.password_hash);
  if (!isValid) {
    req.session.loginError = 'Invalid retailer credentials.';
    return res.redirect('/portal/login');
  }

  const retailer = dbLayer.getRetailerByUserId(user.id);
  if (!retailer || retailer.status !== 'active') {
    req.session.loginError = 'Retailer account is inactive or suspended. Please contact store management.';
    return res.redirect('/portal/login');
  }

  req.session.user = {
    id: user.id,
    retailerId: retailer.id,
    username: user.username,
    fullName: user.full_name,
    businessName: retailer.business_name,
    role: user.role
  };

  const returnTo = req.session.returnTo || '/portal/dashboard';
  delete req.session.returnTo;
  return res.redirect(returnTo);
});

// 3. Retailer Logout
router.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/portal/login');
  });
});

// 4. Retailer Dashboard
router.get('/dashboard', requireRetailerAuth, (req, res) => {
  const retailerId = req.session.user.retailerId;
  const retailer = dbLayer.getRetailerById(retailerId);
  const stats = dbLayer.getPortalStats(retailerId);
  const recentTxns = dbLayer.getBillTransactions({ retailerId, limit: 5 });
  const commissions = dbLayer.getCommissionSettings();

  res.render('portal/dashboard', {
    pageTitle: 'Retailer Portal - Dashboard',
    retailer,
    stats,
    recentTxns,
    commissions
  });
});

// 5. Bill Payment Form
router.get('/bill-pay', requireRetailerAuth, (req, res) => {
  const retailerId = req.session.user.retailerId;
  const retailer = dbLayer.getRetailerById(retailerId);
  const balanceInfo = dbLayer.getRetailerEffectiveBalance(retailerId);
  const commissions = dbLayer.getCommissionSettings();

  res.render('portal/bill-pay', {
    pageTitle: 'Retailer Portal - Submit Customer Bill Payment',
    retailer,
    balanceInfo,
    commissions
  });
});

// 6. Submit Bill Payment API
router.post('/api/bill-pay', requireRetailerAuth, (req, res) => {
  try {
    const retailerId = req.session.user.retailerId;
    const {
      serviceCategory,
      serviceProvider,
      consumerNumber,
      customerName,
      customerPhone,
      billAmount
    } = req.body;

    if (!serviceCategory || !serviceProvider || !consumerNumber || !customerName || !customerPhone || !billAmount) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required to submit bill payment.'
      });
    }

    const cleanAmount = parseFloat(billAmount);
    if (isNaN(cleanAmount) || cleanAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid bill amount greater than ₹0.'
      });
    }

    const txn = dbLayer.createBillTransaction({
      retailerId,
      serviceCategory,
      serviceProvider,
      consumerNumber: consumerNumber.trim(),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      billAmount: cleanAmount
    });

    return res.status(201).json({
      success: true,
      reference: txn.reference,
      commissionAmount: txn.commission_amount,
      message: `Bill payment request submitted successfully! Reference: ${txn.reference}`
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message || 'Failed to submit bill payment.'
    });
  }
});

// 7. Transaction History View
router.get('/transactions', requireRetailerAuth, (req, res) => {
  const retailerId = req.session.user.retailerId;
  const retailer = dbLayer.getRetailerById(retailerId);
  const { status, category, search } = req.query;

  const transactions = dbLayer.getBillTransactions({
    retailerId,
    status,
    category,
    search,
    limit: 100
  });

  res.render('portal/transactions', {
    pageTitle: 'Retailer Portal - Transaction History',
    retailer,
    transactions,
    filters: { status: status || 'all', category: category || 'all', search: search || '' }
  });
});

// 8. Single Transaction Detail API
router.get('/api/transactions/:reference', requireRetailerAuth, (req, res) => {
  const { reference } = req.params;
  const txn = dbLayer.getBillTransactionByReference(reference);
  if (!txn || txn.retailer_id !== req.session.user.retailerId) {
    return res.status(404).json({ success: false, message: 'Transaction not found' });
  }
  return res.json({ success: true, transaction: txn });
});

// 9. Printable / Downloadable Transaction Receipt
router.get('/transactions/:reference/receipt', requireRetailerAuth, (req, res) => {
  const { reference } = req.params;
  const txn = dbLayer.getBillTransactionByReference(reference);
  if (!txn || txn.retailer_id !== req.session.user.retailerId) {
    return res.status(404).send('Transaction receipt not found.');
  }

  res.render('portal/receipt', {
    pageTitle: `Receipt - ${txn.reference}`,
    txn
  });
});

// 10. Wallet Ledger Statement View
router.get('/wallet', requireRetailerAuth, (req, res) => {
  const retailerId = req.session.user.retailerId;
  const retailer = dbLayer.getRetailerById(retailerId);
  const balanceInfo = dbLayer.getRetailerEffectiveBalance(retailerId);
  const ledger = dbLayer.getWalletLedger({ retailerId, limit: 100 });

  res.render('portal/wallet', {
    pageTitle: 'Retailer Portal - Virtual Wallet & Passbook',
    retailer,
    balanceInfo,
    ledger
  });
});

// 11. Export Transactions CSV
router.get('/api/export-transactions', requireRetailerAuth, (req, res) => {
  const retailerId = req.session.user.retailerId;
  const transactions = dbLayer.getBillTransactions({ retailerId, limit: 1000 });

  const headers = ['Reference', 'Date', 'Category', 'Provider', 'Consumer No', 'Customer Name', 'Phone', 'Bill Amount', 'Commission', 'Status', 'Operator Receipt'];
  const rows = transactions.map(t => [
    `"${t.reference}"`,
    `"${t.created_at}"`,
    `"${t.service_category}"`,
    `"${t.service_provider}"`,
    `"${t.consumer_number}"`,
    `"${t.customer_name}"`,
    `"${t.customer_phone}"`,
    t.bill_amount.toFixed(2),
    t.commission_amount.toFixed(2),
    `"${t.status}"`,
    `"${t.receipt_ref || ''}"`
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename=balaji-transactions-${Date.now()}.csv`);
  return res.send(csvContent);
});

module.exports = router;
