/**
 * Balaji Mobile - Phase 4: Retailer & Merchant B2B Portal Automated Tests
 */

const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const app = require('../server/app');
const dbLayer = require('../db/database');

test('Phase 4: Retailer & Merchant Management Portal Test Suite', async (t) => {
  let server;
  let baseUrl;

  await t.test('Server boot and port binding', async () => {
    server = http.createServer(app);
    await new Promise(resolve => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
    assert.ok(port > 0);
  });

  await t.test('1. Retailer Auth Guard: unauthenticated requests redirect to /portal/login', async () => {
    const res = await fetch(`${baseUrl}/portal/dashboard`, { redirect: 'manual' });
    assert.strictEqual(res.status, 302);
    assert.ok(res.headers.get('location').includes('/portal/login'));
  });

  await t.test('2. Retailer Login: authenticate retailer1 with Retailer@Balaji2026', async () => {
    const params = new URLSearchParams();
    params.append('username', 'retailer1');
    params.append('password', 'Retailer@Balaji2026');

    const res = await fetch(`${baseUrl}/portal/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
      redirect: 'manual'
    });

    assert.strictEqual(res.status, 302);
    assert.ok(res.headers.get('location').includes('/portal/dashboard'));
    const cookie = res.headers.get('set-cookie');
    assert.ok(cookie && cookie.includes('connect.sid'));
  });

  await t.test('3. Balance Check: retailer has initial balance and calculation operates correctly', async () => {
    const retailer = dbLayer.getRetailerByUserId(dbLayer.findUserByUsername('retailer1').id);
    assert.ok(retailer);
    assert.strictEqual(retailer.business_name, 'Maur Telecom & Pay Point');

    const balInfo = dbLayer.getRetailerEffectiveBalance(retailer.id);
    assert.ok(balInfo.walletBalance >= 10000);
    assert.strictEqual(balInfo.effectiveBalance, balInfo.walletBalance - balInfo.pendingHold);
  });

  await t.test('4. Bill Submission Validation: reject bill when amount exceeds balance', async () => {
    const retailer = dbLayer.getRetailerByUserId(dbLayer.findUserByUsername('retailer1').id);
    const hugeAmount = retailer.wallet_balance + 500000;

    assert.throws(() => {
      dbLayer.createBillTransaction({
        retailerId: retailer.id,
        serviceCategory: 'electricity',
        serviceProvider: 'PSPCL',
        consumerNumber: '500123999',
        customerName: 'Aman Deep',
        customerPhone: '9417024178',
        billAmount: hugeAmount
      });
    }, /Insufficient wallet balance/);
  });

  let createdTxn;
  await t.test('5. Bill Submission Success: create bill with valid amount and verify pending status', async () => {
    const retailer = dbLayer.getRetailerByUserId(dbLayer.findUserByUsername('retailer1').id);
    const initialBalInfo = dbLayer.getRetailerEffectiveBalance(retailer.id);

    createdTxn = dbLayer.createBillTransaction({
      retailerId: retailer.id,
      serviceCategory: 'electricity',
      serviceProvider: 'PSPCL',
      consumerNumber: '500987654',
      customerName: 'Karamjit Singh',
      customerPhone: '9876543210',
      billAmount: 1200.00
    });

    assert.ok(createdTxn);
    assert.ok(createdTxn.reference.startsWith('BM-TXN-'));
    assert.strictEqual(createdTxn.status, 'pending');
    assert.strictEqual(createdTxn.bill_amount, 1200.00);
    // 0.5% commission on electricity = 6.00
    assert.strictEqual(createdTxn.commission_amount, 6.00);

    // Verify hold reflected in effective balance
    const postBalInfo = dbLayer.getRetailerEffectiveBalance(retailer.id);
    assert.strictEqual(postBalInfo.pendingHold, initialBalInfo.pendingHold + 1200.00);
    assert.strictEqual(postBalInfo.effectiveBalance, postBalInfo.walletBalance - postBalInfo.pendingHold);
  });

  await t.test('6. Admin Process Bill: mark successful, verify wallet deduction, commission credit & ledger', async () => {
    const retailer = dbLayer.getRetailerById(createdTxn.retailer_id);
    const initialWallet = retailer.wallet_balance;

    const settled = dbLayer.processBillTransaction(createdTxn.reference, {
      status: 'successful',
      receiptRef: 'PSPCL-REC-892147',
      adminNotes: 'Payment settled via PSPCL counter portal',
      processedBy: 'Admin Balaji'
    });

    assert.strictEqual(settled.status, 'successful');
    assert.strictEqual(settled.receipt_ref, 'PSPCL-REC-892147');
    assert.strictEqual(settled.processed_by, 'Admin Balaji');

    // Check retailer balance: initialWallet - 1200 + 6 = initialWallet - 1194.00
    const updatedRetailer = dbLayer.getRetailerById(createdTxn.retailer_id);
    const expectedBal = parseFloat((initialWallet - 1200.00 + 6.00).toFixed(2));
    assert.strictEqual(updatedRetailer.wallet_balance, expectedBal);

    // Verify wallet ledger entries
    const ledger = dbLayer.getWalletLedger({ retailerId: retailer.id, limit: 10 });
    const deductionEntry = ledger.find(e => e.action_type === 'bill_deduction' && e.reference_id === createdTxn.reference);
    const commissionEntry = ledger.find(e => e.action_type === 'commission_payout' && e.reference_id === createdTxn.reference);

    assert.ok(deductionEntry);
    assert.strictEqual(deductionEntry.amount, 1200.00);
    assert.ok(commissionEntry);
    assert.strictEqual(commissionEntry.amount, 6.00);
  });

  await t.test('7. Bill Rejection: mark bill failed and verify hold is released with no wallet penalty', async () => {
    const retailer = dbLayer.getRetailerByUserId(dbLayer.findUserByUsername('retailer1').id);
    const initialWallet = retailer.wallet_balance;

    const failedTxn = dbLayer.createBillTransaction({
      retailerId: retailer.id,
      serviceCategory: 'dth',
      serviceProvider: 'Tata Play',
      consumerNumber: '1004928192',
      customerName: 'Suresh Kumar',
      customerPhone: '9417024178',
      billAmount: 500.00
    });

    // Mark failed
    const processedFailed = dbLayer.processBillTransaction(failedTxn.reference, {
      status: 'failed',
      adminNotes: 'Customer subscriber ID invalid at operator desk',
      processedBy: 'Admin'
    });

    assert.strictEqual(processedFailed.status, 'failed');

    // Wallet balance should remain identical
    const finalRetailer = dbLayer.getRetailerById(retailer.id);
    assert.strictEqual(finalRetailer.wallet_balance, initialWallet);
  });

  await t.test('8. Admin Manual Top-up & Debit adjustments operate cleanly', async () => {
    const retailer = dbLayer.getRetailerByUserId(dbLayer.findUserByUsername('retailer1').id);
    const startBal = retailer.wallet_balance;

    // Credit top-up
    const afterCredit = dbLayer.adjustRetailerWallet(retailer.id, {
      type: 'credit',
      amount: 2500.00,
      reason: 'Cash top-up at Maur store',
      adminUser: 'Manager'
    });
    assert.strictEqual(afterCredit.wallet_balance, parseFloat((startBal + 2500.00).toFixed(2)));

    // Debit adjustment
    const afterDebit = dbLayer.adjustRetailerWallet(retailer.id, {
      type: 'debit',
      amount: 500.00,
      reason: 'Adjustment debit correction',
      adminUser: 'Manager'
    });
    assert.strictEqual(afterDebit.wallet_balance, parseFloat((startBal + 2000.00).toFixed(2)));
  });

  await t.test('9. Commission Configuration can be updated', async () => {
    const updated = dbLayer.updateCommissionSetting('mobile_recharge', {
      commissionType: 'percentage',
      commissionValue: 2.00,
      isActive: 1
    });

    assert.strictEqual(updated.service_category, 'mobile_recharge');
    assert.strictEqual(updated.commission_value, 2.00);

    const calc = dbLayer.calculateCommission('mobile_recharge', 1000.00);
    assert.strictEqual(calc, 20.00); // 2% of 1000
  });

  // Teardown
  t.after(async () => {
    if (server) {
      await new Promise(resolve => server.close(resolve));
    }
  });
});
