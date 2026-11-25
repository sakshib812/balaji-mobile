/**
 * Balaji Mobile - Email Notification Service
 * Sends branded HTML alerts to sales team via Nodemailer SMTP
 * with zero-fail fallback to ./outbox/{reference}.html in dev or when SMTP is unconfigured.
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const nodemailer = require('nodemailer');

const OUTBOX_DIR = path.join(__dirname, '..', '..', 'outbox');
if (!fs.existsSync(OUTBOX_DIR)) {
  fs.mkdirSync(OUTBOX_DIR, { recursive: true });
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEmailHtml(enquiry) {
  const typeLabel = (enquiry.type || 'General').toUpperCase();
  const dateFormatted = new Date(enquiry.created_at || Date.now()).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'full',
    timeStyle: 'short'
  });
  const phoneClean = (enquiry.customer_phone || '').replace(/\D/g, '');
  const waUrl = `https://wa.me/91${phoneClean}?text=${encodeURIComponent(`Hello ${enquiry.customer_name || 'Customer'}, thank you for contacting श्री Bala Ji Mobile [Ref: ${enquiry.reference}].`)}`;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>New Lead: ${escapeHtml(enquiry.reference)}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 24px; background-color: #FAF7F2; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1C1B1F;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #E7DED0; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 16px rgba(184, 18, 42, 0.08);">
    <!-- Brand Header -->
    <tr>
      <td style="padding: 24px; background: linear-gradient(135deg, #B8122A 0%, #9A0F22 100%); text-align: left;">
        <h2 style="margin: 0; color: #FFFFFF; font-size: 20px; font-weight: 800; letter-spacing: -0.02em;">
          श्री Bala Ji <span style="color: #FDF3D6;">Mobile</span>
        </h2>
        <p style="margin: 4px 0 0 0; color: rgba(255, 255, 255, 0.85); font-size: 12px;">Bus Stand Road, Maur Mandi (BTI) · Phone: 94170-24178 · Lead Dispatch</p>
      </td>
    </tr>

    <!-- Body -->
    <tr>
      <td style="padding: 24px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
          <span style="font-size: 11px; background-color: #FBE9EC; color: #B8122A; padding: 4px 10px; border-radius: 99px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">
            ${typeLabel} ENQUIRY
          </span>
          <span style="font-size: 13px; font-family: monospace; font-weight: 700; color: #B8122A;">
            ${escapeHtml(enquiry.reference)}
          </span>
        </div>

        <h3 style="margin: 0 0 16px 0; color: #1C1B1F; font-size: 18px;">Customer Lead Details</h3>

        <table width="100%" cellspacing="0" cellpadding="8" style="font-size: 14px; border-collapse: collapse; margin-bottom: 20px;">
          <tr style="border-bottom: 1px solid #F3EEE6;">
            <td style="width: 35%; color: #5F5B66; font-weight: 600;">Customer Name</td>
            <td style="color: #1C1B1F; font-weight: 700;">${escapeHtml(enquiry.customer_name)}</td>
          </tr>
          <tr style="border-bottom: 1px solid #F3EEE6;">
            <td style="color: #5F5B66; font-weight: 600;">Contact Phone</td>
            <td style="color: #B8122A; font-weight: 700;">
              <a href="tel:+91${phoneClean}" style="color: #B8122A; text-decoration: none;">+91 ${phoneClean}</a>
            </td>
          </tr>
          ${enquiry.mobile_model ? `
          <tr style="border-bottom: 1px solid #F3EEE6;">
            <td style="color: #5F5B66; font-weight: 600;">Handset Model</td>
            <td style="color: #1C1B1F; font-weight: 700;">${escapeHtml(enquiry.mobile_model)} (${escapeHtml(enquiry.mobile_brand || '')})</td>
          </tr>
          ` : ''}
          ${enquiry.mobile_variant ? `
          <tr style="border-bottom: 1px solid #F3EEE6;">
            <td style="color: #5F5B66; font-weight: 600;">Variant / Color</td>
            <td style="color: #1C1B1F;">${escapeHtml(enquiry.mobile_variant)} / ${escapeHtml(enquiry.mobile_color || 'Any')} (Qty: ${enquiry.mobile_quantity || 1})</td>
          </tr>
          ` : ''}
          ${enquiry.utility_service ? `
          <tr style="border-bottom: 1px solid #F3EEE6;">
            <td style="color: #5F5B66; font-weight: 600;">Utility Service</td>
            <td style="color: #B8122A; font-weight: 700;">${escapeHtml(enquiry.utility_service)} (${escapeHtml(enquiry.utility_biller || 'All Boards')})</td>
          </tr>
          ` : ''}
          ${enquiry.utility_consumer_number ? `
          <tr style="border-bottom: 1px solid #F3EEE6;">
            <td style="color: #5F5B66; font-weight: 600;">Consumer / Bill ID</td>
            <td style="color: #1C1B1F; font-weight: 700; font-family: monospace;">${escapeHtml(enquiry.utility_consumer_number)}</td>
          </tr>
          ` : ''}
          ${enquiry.gift_card_brand ? `
          <tr style="border-bottom: 1px solid #F3EEE6;">
            <td style="color: #5F5B66; font-weight: 600;">Voucher Brand</td>
            <td style="color: #1C1B1F; font-weight: 700;">${escapeHtml(enquiry.gift_card_brand)} ${enquiry.gift_card_amount ? `(₹${enquiry.gift_card_amount})` : ''} (Qty: ${enquiry.gift_card_quantity || 1})</td>
          </tr>
          ` : ''}
          ${enquiry.business_name ? `
          <tr style="border-bottom: 1px solid #F3EEE6;">
            <td style="color: #5F5B66; font-weight: 600;">Shop / Business</td>
            <td style="color: #1C1B1F;">${escapeHtml(enquiry.business_name)}</td>
          </tr>
          ` : ''}
          ${enquiry.message ? `
          <tr>
            <td style="color: #5F5B66; font-weight: 600; vertical-align: top;">Customer Note</td>
            <td style="color: #1C1B1F; background-color: #FAF7F2; border-radius: 6px; padding: 10px;">${escapeHtml(enquiry.message)}</td>
          </tr>
          ` : ''}
        </table>

        <!-- Direct Customer Follow-up Action Buttons -->
        <div style="margin-top: 18px; padding: 14px; background: #FAF7F2; border: 1px solid #E7DED0; border-radius: 10px; text-align: center;">
          <a href="${waUrl}" target="_blank" style="display: inline-block; background: #16803C; color: #FFFFFF; font-weight: 700; font-size: 13px; text-decoration: none; padding: 8px 18px; border-radius: 99px; margin-right: 6px;">WhatsApp Customer &rarr;</a>
          <a href="tel:+91${phoneClean}" style="display: inline-block; background: #B8122A; color: #FFFFFF; font-weight: 700; font-size: 13px; text-decoration: none; padding: 8px 18px; border-radius: 99px;">Call +91 ${phoneClean}</a>
        </div>

        <div style="font-size: 12px; color: #5F5B66; text-align: right; margin-top: 14px;">
          Received: ${dateFormatted}
        </div>
      </td>
    </tr>

    <!-- Footer -->
    <tr>
      <td style="padding: 16px 24px; background-color: #FAF7F2; border-top: 1px solid #E7DED0; text-align: center; font-size: 12px; color: #5F5B66;">
        Delivered to <strong>belhekarsakshi@gmail.com</strong> · श्री Bala Ji Mobile Maur Mandi (BTI) · Phone: 94170-24178
      </td>
    </tr>
  </table>
</body>
</html>
`;
}

/**
 * Dispatches enquiry payload to Google Apps Script Web App webhook (with redirect support)
 */
function sendGoogleScriptRequest(targetUrl, method, data, redirectCount = 0) {
  if (redirectCount > 3) return Promise.resolve({ ok: false, error: 'Too many redirects' });
  return new Promise((resolve) => {
    try {
      const parsedUrl = new URL(targetUrl);
      const client = parsedUrl.protocol === 'https:' ? https : http;
      const options = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
        path: parsedUrl.pathname + parsedUrl.search,
        method: method,
        headers: data ? {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(data)
        } : {},
        timeout: 10000
      };

      const req = client.request(options, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          // Google Apps Script redirects after processing POST
          return sendGoogleScriptRequest(res.headers.location, 'GET', null, redirectCount + 1).then(resolve);
        }
        let respBody = '';
        res.on('data', chunk => respBody += chunk);
        res.on('end', () => {
          console.log(`[Google Apps Script] Webhook confirmed (${res.statusCode}): ${respBody.slice(0, 120)}`);
          resolve({ ok: true, status: res.statusCode, body: respBody });
        });
      });

      req.on('error', (err) => {
        console.warn(`[Google Apps Script] Request error: ${err.message}`);
        resolve({ ok: false, error: err.message });
      });

      req.on('timeout', () => {
        req.destroy();
        console.warn('[Google Apps Script] Request timeout');
        resolve({ ok: false, error: 'timeout' });
      });

      if (data) req.write(data);
      req.end();
    } catch (e) {
      console.warn(`[Google Apps Script] Execution error: ${e.message}`);
      resolve({ ok: false, error: e.message });
    }
  });
}

function dispatchToGoogleScript(enquiry) {
  // CRITICAL: Only dispatch to Google Script/Sheet when enquiry details are fully provided
  // Never send during automated unit tests or when customer details are incomplete
  if (process.env.NODE_ENV === 'test' || enquiry.reference?.includes('TEST')) {
    return Promise.resolve({ ok: true, skipped: 'test-environment' });
  }

  // Strict check: must have valid customer name and 10-digit mobile number
  const phoneClean = (enquiry.customer_phone || '').replace(/\D/g, '');
  if (!enquiry.customer_name || enquiry.customer_name.trim().length < 2 || phoneClean.length !== 10) {
    return Promise.resolve({ ok: false, error: 'Incomplete or unverified customer details' });
  }

  const scriptUrl = process.env.GOOGLE_SCRIPT_URL;
  if (!scriptUrl) return Promise.resolve(null);

  const postData = JSON.stringify({
    reference: enquiry.reference,
    customerName: enquiry.customer_name,
    customerPhone: enquiry.customer_phone,
    email: enquiry.email || '',
    businessName: enquiry.business_name || '',
    type: enquiry.type,
    mobile_brand: enquiry.mobile_brand,
    mobile_model: enquiry.mobile_model,
    mobile_variant: enquiry.mobile_variant,
    mobile_color: enquiry.mobile_color,
    mobile_quantity: enquiry.mobile_quantity,
    utility_service: enquiry.utility_service,
    utility_biller: enquiry.utility_biller,
    utility_consumer_number: enquiry.utility_consumer_number,
    gift_card_brand: enquiry.gift_card_brand,
    gift_card_amount: enquiry.gift_card_amount,
    gift_card_quantity: enquiry.gift_card_quantity,
    message: enquiry.message || enquiry.notes || '',
    sourcePage: enquiry.source_page || '/'
  });

  return sendGoogleScriptRequest(scriptUrl, 'POST', postData);
}

const emailService = {
  async dispatchEnquiryNotification(enquiry) {
    const notifyEmail = process.env.SALES_NOTIFY_EMAIL || 'belhekarsakshi@gmail.com';
    const htmlContent = buildEmailHtml(enquiry);
    const subject = `[New Lead] ${enquiry.reference} - ${enquiry.customer_name} (${(enquiry.type || 'General').toUpperCase()})`;

    // Asynchronously dispatch to Google Apps Script if URL is configured
    dispatchToGoogleScript(enquiry).catch(err => console.warn('[Google Script Dispatch Err]', err));

    // Check if SMTP credentials exist
    const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

    if (hasSmtp) {
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: parseInt(process.env.SMTP_PORT || '465', 10),
          secure: process.env.SMTP_SECURE !== 'false',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
          }
        });

        await transporter.sendMail({
          from: process.env.MAIL_FROM || `"श्री Bala Ji Mobile" <no-reply@balajimobile.local>`,
          to: notifyEmail,
          subject,
          html: htmlContent
        });

        console.log(`[Email Dispatch] Sent to ${notifyEmail} via SMTP for ${enquiry.reference}`);
        return { delivered: true, mode: 'smtp', recipient: notifyEmail };
      } catch (err) {
        console.warn(`[Email Dispatch] SMTP error: ${err.message}. Writing fallback to outbox.`);
      }
    }

    // Dev / Unconfigured Fallback to Outbox
    const outboxPath = path.join(OUTBOX_DIR, `${enquiry.reference}.html`);
    fs.writeFileSync(outboxPath, htmlContent, 'utf-8');
    console.log(`[Email Dispatch] Saved outbox preview: ${outboxPath}`);
    return { delivered: true, mode: 'outbox', outboxPath, recipient: notifyEmail };
  }
};

module.exports = emailService;

