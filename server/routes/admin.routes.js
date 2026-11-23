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

module.exports = router;
