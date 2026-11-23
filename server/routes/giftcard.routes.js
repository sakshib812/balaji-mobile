/**
 * Balaji Mobile - Gift Card Balance Software & Tool Routes
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const dbLayer = require('../../db/database');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// 1. Tool Page View
router.get('/tools/gift-card-balance', (req, res) => {
  const stats = dbLayer.getGiftCardStats();
  res.render('tools/gift-card-balance', {
    pageTitle: 'Gift Card Balance & Validity Check Software | Balaji Mobile',
    metaDescription: 'Instant single card and bulk Excel/CSV verification for Amazon, Flipkart, Croma, Myntra, Swiggy, and other brand gift vouchers.',
    stats
  });
});

// 2. Download Sample CSV Template
router.get('/tools/gift-card-balance/sample-template.csv', (req, res) => {
  const sampleCsv = `Brand,CardNumber,PIN
Amazon,AMZN-8832-1094-7721,4821
Flipkart,FLPK-4421-9982-1049,9921
Myntra,MYNT-1123-5564-8890,1234
Croma,CRMA-7712-4439-0012,5566
Swiggy,SWGY-3321-7788-9944,7788
Zomato,ZMTO-9988-1122-3344,1122
BookMyShow,BMSH-5544-2211-6677,3344
MakeMyTrip,MMTR-8811-9922-4455,6677`;

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=balaji-gift-cards-sample.csv');
  return res.send(sampleCsv);
});

// 3. Single Card Verification API
router.post('/api/gift-cards/verify-balance', (req, res) => {
  try {
    const { brand, cardNumber, pinCode } = req.body;
    if (!cardNumber || !pinCode) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both Card Number / Code and Security PIN.'
      });
    }

    const queriedBy = req.session && req.session.user ? req.session.user.username : 'Customer';
    const result = dbLayer.verifySingleGiftCard({
      brand,
      cardNumber,
      pinCode,
      queriedBy
    });

    return res.json({
      success: true,
      result
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message || 'Verification failed.'
    });
  }
});

// 4. Bulk File / Text Upload Verification API
router.post('/api/gift-cards/bulk-verify', upload.single('bulkFile'), (req, res) => {
  try {
    let items = [];
    let fileName = 'pasted_batch.csv';

    if (req.file) {
      fileName = req.file.originalname;
      const fileContent = req.file.buffer.toString('utf-8');
      items = parseCsvOrTabular(fileContent);
    } else if (req.body && req.body.batchText) {
      items = parseCsvOrTabular(req.body.batchText);
    } else if (req.body && Array.isArray(req.body.items)) {
      items = req.body.items;
    }

    if (items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid card rows found in file or pasted text. Required columns: Brand, CardNumber, PIN.'
      });
    }

    const queriedBy = req.session && req.session.user ? req.session.user.username : 'Public Batch';
    const batchResult = dbLayer.verifyBulkGiftCards({
      items,
      fileName,
      queriedBy
    });

    return res.json({
      success: true,
      batch: batchResult
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message || 'Bulk verification failed.'
    });
  }
});

// 5. Export Batch Verification Results as CSV
router.get('/api/gift-cards/export-batch/:batchId', (req, res) => {
  const { batchId } = req.params;
  const batch = dbLayer.getGiftCardBatchById(batchId);
  if (!batch) {
    return res.status(404).send('Batch record not found.');
  }

  const items = dbLayer.getGiftCardBatchItems(batchId);
  const headers = ['Reference', 'Brand', 'Masked Card Number', 'Card Status', 'Balance (INR)', 'Expiry Date', 'Verified At'];
  const rows = items.map(item => [
    `"${item.reference}"`,
    `"${item.brand}"`,
    `"${item.card_number_masked}"`,
    `"${item.card_status.toUpperCase()}"`,
    (item.queried_balance || 0).toFixed(2),
    `"${item.expiry_date || 'N/A'}"`,
    `"${item.created_at}"`
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename=balance-report-${batchId}.csv`);
  return res.send(csvContent);
});

// Helper: Parse CSV or newline/comma/tab separated text into structured array
function parseCsvOrTabular(text) {
  if (!text) return [];
  const lines = text.trim().split(/\r?\n/);
  if (lines.length === 0) return [];

  const items = [];
  let headerIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i].trim();
    if (!rawLine) continue;

    // Split by comma or tab or semicolon
    let cols = [];
    if (rawLine.includes('\t')) {
      cols = rawLine.split('\t');
    } else if (rawLine.includes(';')) {
      cols = rawLine.split(';');
    } else {
      cols = rawLine.split(',');
    }

    cols = cols.map(c => c.replace(/["']/g, '').trim());

    // Check if line is header
    const lowerCols = cols.map(c => c.toLowerCase());
    if (lowerCols.includes('brand') || lowerCols.includes('cardnumber') || lowerCols.includes('card') || lowerCols.includes('pin')) {
      headerIndex = i;
      continue;
    }

    if (cols.length >= 2) {
      let brand = 'Brand Voucher';
      let cardNumber = '';
      let pinCode = '';

      if (cols.length >= 3) {
        brand = cols[0];
        cardNumber = cols[1];
        pinCode = cols[2];
      } else {
        cardNumber = cols[0];
        pinCode = cols[1];
      }

      if (cardNumber && pinCode) {
        items.push({ brand, cardNumber, pinCode });
      }
    }
  }

  return items;
}

module.exports = router;
