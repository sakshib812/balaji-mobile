/**
 * Balaji Mobile - Email Notification Service
 * Sends branded HTML alerts to sales team via Nodemailer SMTP
 * with zero-fail fallback to ./outbox/{reference}.html in dev or when SMTP is unconfigured.
 */

const fs = require('fs');
const path = require('path');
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
  const dateFormatted = new Date(enquiry.created_at).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'full',
    timeStyle: 'short'
  });

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>New Lead: ${escapeHtml(enquiry.reference)}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 24px; background-color: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #334155;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);">
    <!-- Brand Header -->
    <tr>
      <td style="padding: 24px; background-color: #0F172A; text-align: left; border-bottom: 3px solid #2563EB;">
        <h2 style="margin: 0; color: #FFFFFF; font-size: 20px; font-weight: 800; letter-spacing: -0.02em;">
          Balaji <span style="color: #38BDF8;">Mobile</span>
        </h2>
        <p style="margin: 4px 0 0 0; color: #94A3B8; font-size: 12px;">Maur Mandi (BTI) · New Lead Dispatch</p>
      </td>
    </tr>

    <!-- Body -->
    <tr>
      <td style="padding: 24px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
          <span style="font-size: 12px; background-color: #EFF6FF; color: #2563EB; padding: 4px 10px; border-radius: 99px; font-weight: 700; text-transform: uppercase;">
            ${typeLabel} ENQUIRY
          </span>
          <span style="font-size: 13px; font-family: monospace; font-weight: 700; color: #0F172A;">
            ${escapeHtml(enquiry.reference)}
          </span>
        </div>

        <h3 style="margin: 0 0 16px 0; color: #0F172A; font-size: 18px;">Customer Lead Details</h3>

        <table width="100%" cellspacing="0" cellpadding="8" style="font-size: 14px; border-collapse: collapse; margin-bottom: 20px;">
          <tr style="border-bottom: 1px solid #F1F5F9;">
            <td style="width: 35%; color: #64748B; font-weight: 600;">Customer Name</td>
            <td style="color: #0F172A; font-weight: 700;">${escapeHtml(enquiry.customer_name)}</td>
          </tr>
          <tr style="border-bottom: 1px solid #F1F5F9;">
            <td style="color: #64748B; font-weight: 600;">Contact Phone</td>
            <td style="color: #2563EB; font-weight: 700;">
              <a href="tel:+91${escapeHtml(enquiry.customer_phone)}" style="color: #2563EB; text-decoration: none;">+91 ${escapeHtml(enquiry.customer_phone)}</a>
            </td>
          </tr>
          ${enquiry.mobile_model ? `
          <tr style="border-bottom: 1px solid #F1F5F9;">
            <td style="color: #64748B; font-weight: 600;">Handset Model</td>
            <td style="color: #0F172A; font-weight: 700;">${escapeHtml(enquiry.mobile_model)} (${escapeHtml(enquiry.mobile_brand || '')})</td>
          </tr>
          ` : ''}
          ${enquiry.mobile_variant ? `
          <tr style="border-bottom: 1px solid #F1F5F9;">
            <td style="color: #64748B; font-weight: 600;">Variant / Color</td>
            <td style="color: #0F172A;">${escapeHtml(enquiry.mobile_variant)} / ${escapeHtml(enquiry.mobile_color || 'Any')}</td>
          </tr>
          ` : ''}
          ${enquiry.utility_consumer_number ? `
          <tr style="border-bottom: 1px solid #F1F5F9;">
            <td style="color: #64748B; font-weight: 600;">Consumer / Bill ID</td>
            <td style="color: #0F172A; font-weight: 700;">${escapeHtml(enquiry.utility_consumer_number)}</td>
          </tr>
          ` : ''}
          ${enquiry.gift_card_brand ? `
          <tr style="border-bottom: 1px solid #F1F5F9;">
            <td style="color: #64748B; font-weight: 600;">Voucher Brand</td>
            <td style="color: #0F172A; font-weight: 700;">${escapeHtml(enquiry.gift_card_brand)} (Qty: ${enquiry.gift_card_quantity || 1})</td>
          </tr>
          ` : ''}
          ${enquiry.message ? `
          <tr>
            <td style="color: #64748B; font-weight: 600; vertical-align: top;">Customer Message</td>
            <td style="color: #334155; background-color: #F8FAFC; border-radius: 6px; padding: 10px;">${escapeHtml(enquiry.message)}</td>
          </tr>
          ` : ''}
        </table>

        <div style="font-size: 12px; color: #94A3B8; text-align: right;">
          Received: ${dateFormatted}
        </div>
      </td>
    </tr>

    <!-- Footer -->
    <tr>
      <td style="padding: 16px 24px; background-color: #F8FAFC; border-top: 1px solid #E2E8F0; text-align: center; font-size: 12px; color: #64748B;">
        Balaji Mobile Lead Automation · Maur Mandi (BTI) · Phone: 94170-24178
      </td>
    </tr>
  </table>
</body>
</html>
`;
}

const emailService = {
  async dispatchEnquiryNotification(enquiry) {
    const notifyEmail = process.env.SALES_NOTIFY_EMAIL || 'manager@balajimobile.local';
    const htmlContent = buildEmailHtml(enquiry);
    const subject = `[New Lead] ${enquiry.reference} - ${enquiry.customer_name} (${enquiry.type.toUpperCase()})`;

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
          from: process.env.MAIL_FROM || `"Balaji Mobile" <no-reply@balajimobile.local>`,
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
    return { delivered: true, mode: 'outbox', outboxPath };
  }
};

module.exports = emailService;
