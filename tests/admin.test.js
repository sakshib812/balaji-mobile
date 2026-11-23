/**
 * Balaji Mobile - Phase 3 Admin & Lead Pipeline Tests
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const dbLayer = require('../db/database');
const emailService = require('../server/services/email.service');
const app = require('../server/app');

let server;
let baseUrl;

test.before((t, done) => {
  server = http.createServer(app);
  server.listen(0, () => {
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
    done();
  });
});

test.after((t, done) => {
  server.close(done);
});

test('SQLite database initializes tables and default admin user', () => {
  const admin = dbLayer.findUserByUsername('admin');
  assert.ok(admin, 'Admin user should exist');
  assert.equal(admin.role, 'admin');
  assert.equal(admin.full_name, 'Balaji Store Manager');
});

test('Lead persistence: createEnquiry writes to SQLite and assigns sequential reference', () => {
  const enquiry = dbLayer.createEnquiry({
    type: 'mobile',
    customerName: 'Jatinder Pal',
    customerPhone: '9417024178',
    itemTitle: 'iPhone 16 Pro',
    brand: 'Apple',
    variant: '256GB'
  });

  assert.ok(enquiry);
  assert.ok(enquiry.reference.startsWith('BM-MOB-'));
  assert.equal(enquiry.status, 'new');
  assert.equal(enquiry.customer_name, 'Jatinder Pal');

  // Verify retrieval
  const fetched = dbLayer.getEnquiryByRef(enquiry.reference);
  assert.equal(fetched.customer_phone, '9417024178');
  assert.equal(fetched.mobile_model, 'iPhone 16 Pro');
});

test('Email notification writes responsive HTML to ./outbox/{reference}.html', async () => {
  const enquiry = dbLayer.createEnquiry({
    type: 'utility',
    customerName: 'Suman Rani',
    customerPhone: '9876543210',
    itemTitle: 'Electricity Bill Payment',
    consumerNumber: '500123987'
  });

  const res = await emailService.dispatchEnquiryNotification(enquiry);
  assert.equal(res.delivered, true);
  assert.ok(res.outboxPath || res.mode === 'smtp');

  if (res.outboxPath) {
    assert.ok(fs.existsSync(res.outboxPath), 'Outbox file must exist on disk');
    const content = fs.readFileSync(res.outboxPath, 'utf-8');
    assert.ok(content.includes(enquiry.reference));
    assert.ok(content.includes('Suman Rani'));
    assert.ok(content.includes('500123987'));
  }
});

test('Admin Auth Guard: unauthenticated requests to /admin/enquiries are redirected to /admin/login', async () => {
  const res = await fetch(`${baseUrl}/admin/enquiries`, {
    redirect: 'manual'
  });
  assert.equal(res.status, 302);
  const location = res.headers.get('location');
  assert.ok(location.includes('/admin/login'));
});

test('Admin Login & Status Workflow: authenticate, fetch leads, and transition status', async () => {
  // 1. Bad password fails
  const badLoginRes = await fetch(`${baseUrl}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ username: 'admin', password: 'wrongpassword' }),
    redirect: 'manual'
  });
  const badLoginHtml = await badLoginRes.text();
  assert.ok(badLoginHtml.includes('Invalid username or password'));

  // 2. Good password succeeds and sets session cookie
  const loginRes = await fetch(`${baseUrl}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ username: 'admin', password: 'Admin@Balaji2026' }),
    redirect: 'manual'
  });
  assert.equal(loginRes.status, 302);
  const sessionCookie = loginRes.headers.get('set-cookie');
  assert.ok(sessionCookie, 'Session cookie must be returned');

  // Extract connect.sid cookie value
  const cookieHeader = sessionCookie.split(';')[0];

  // 3. Authenticated request to /admin/enquiries returns 200 and renders leads
  const adminPageRes = await fetch(`${baseUrl}/admin/enquiries`, {
    headers: { 'Cookie': cookieHeader }
  });
  assert.equal(adminPageRes.status, 200);
  const adminHtml = await adminPageRes.text();
  assert.ok(adminHtml.includes('Operations Console'));
  assert.ok(adminHtml.includes('Total Leads'));

  // 4. Update status via protected API
  const testLead = dbLayer.createEnquiry({
    type: 'voucher',
    customerName: 'Navjot Kaur',
    customerPhone: '9417024178',
    itemTitle: 'Amazon Pay Gift Card'
  });

  const updateRes = await fetch(`${baseUrl}/admin/api/enquiries/${testLead.reference}/status`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookieHeader
    },
    body: JSON.stringify({ status: 'converted', notes: 'Payment confirmed at counter' })
  });
  assert.equal(updateRes.status, 200);
  const updateData = await updateRes.json();
  assert.equal(updateData.success, true);
  assert.equal(updateData.enquiry.status, 'converted');

  // Check activity history
  const activity = dbLayer.getEnquiryActivity(testLead.reference);
  assert.ok(activity.length >= 2, 'Should have Created and Status Change logs');
  assert.equal(activity[0].to_status, 'converted');
});
