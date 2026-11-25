/**
 * ============================================================================
 * BALAJI MOBILE - Google Apps Script Enquiry Processor & Email Notifier
 * ============================================================================
 * 
 * Target Notification Email: belhekarsakshi@gmail.com
 * Brand: M/s. Shri Bala Ji Mobile (Maur Mandi, Punjab · 94170-24178)
 * 
 * This script runs in Google Apps Script (connected to a private Google Sheet):
 * 1. Receives form submissions from the Balaji Mobile website:
 *    - New 5G Handset Enquiries (Apple, Samsung, OnePlus, Vivo, Oppo, Realme, Xiaomi)
 *    - Utility Bill Clearance Enquiries (Electricity, Mobile & DTH, Gas, Water, etc.)
 *    - Digital Brand Gift Card Enquiries
 *    - Contact & Retailer Desk Messages
 * 2. Appends every enquiry as a new structured row in your Google Sheet tab "Enquiries".
 * 3. Dispatches a high-contrast Balaji Mobile HTML email notification to belhekarsakshi@gmail.com.
 * 4. Includes instant 1-click action buttons: "Call Customer", "WhatsApp Chat", and "Reply via Email".
 */

// --- CONFIGURATION ---
var RECIPIENT_EMAIL = "belhekarsakshi@gmail.com";
var BRAND_NAME = "Balaji Mobile";
var STORE_LOCATION = "Bus Stand Road, Near Darshan Diary, Maur Mandi (BTI), Punjab";
var STORE_PHONE = "94170-24178";
var SHEET_TAB_NAME = "Enquiries";

/**
 * ----------------------------------------------------------------------------
 * ONE-CLICK TEST & AUTHORIZATION FUNCTION
 * ----------------------------------------------------------------------------
 * Select "testEmail" from the function dropdown at the top of the Apps Script
 * toolbar and click the Run (▶) button.
 * 
 * 1. Google will prompt: "Authorization required".
 * 2. Click "Review permissions" -> select your Google Account (belhekarsakshi@gmail.com).
 * 3. Click "Advanced" (bottom-left) -> "Go to Untitled project (unsafe)" -> "Allow".
 * 4. A test notification email will instantly arrive in your inbox at belhekarsakshi@gmail.com!
 */
function testEmail() {
  Logger.log("Testing email authorization for: " + RECIPIENT_EMAIL);

  // Initialize or verify sheet
  var sheet = getOrCreateSheet();
  Logger.log("Google Sheet verified: " + sheet.getName());

  // Test MailApp delivery
  MailApp.sendEmail({
    to: RECIPIENT_EMAIL,
    subject: "✅ [" + BRAND_NAME + "] Google Apps Script Email Access Verified!",
    body: "Congratulations!\n\nYour Google Apps Script is authorized and successfully sending enquiry notifications to " + RECIPIENT_EMAIL + ".\n\nYou can now deploy it as a Web App (Deploy > New deployment > Web app > Anyone).",
    name: BRAND_NAME + " Notifications"
  });

  Logger.log("Success! Verification email delivered to: " + RECIPIENT_EMAIL);
}

/**
 * Handle HTTP POST requests from the website (frontend fetch or backend webhook)
 */
function doPost(e) {
  try {
    var data = {};

    // 1. Parse incoming payload (JSON, URL-encoded, or parameter map)
    if (e && e.postData && e.postData.contents) {
      try {
        data = JSON.parse(e.postData.contents);
      } catch (jsonErr) {
        if (e.parameter) {
          data = e.parameter;
        } else {
          data = parseQueryString(e.postData.contents);
        }
      }
    } else if (e && e.parameter) {
      data = e.parameter;
    }

    // 2. Anti-spam honeypot filter
    if (data.honeypot && String(data.honeypot).trim() !== "") {
      return jsonResponse({
        ok: true,
        reference: "BM-SPAM-FILTERED",
        message: "Submission filtered."
      });
    }

    // 3. Format Date & Reference ID
    var now = new Date();
    var istDateStr = Utilities.formatDate(now, "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss");
    var year = Utilities.formatDate(now, "Asia/Kolkata", "yyyy");

    var sheet = getOrCreateSheet();
    var lastRow = sheet.getLastRow();
    var seqNumber = ("0000" + Math.max(1, lastRow)).slice(-4);
    var reference = data.reference || ("BM-" + year + "-" + seqNumber);

    // 4. Extract & standardize customer fields
    var customerName = cleanText(data.customerName || data.fullName || (cleanText(data.firstName) + " " + cleanText(data.lastName)).trim() || "Customer");
    var customerPhone = cleanText(data.customerPhone || data.mobile || "").replace(/\D/g, "");
    var email = cleanText(data.email || "");
    var businessName = cleanText(data.businessName || data.shopName || "");
    var enquiryType = cleanText(data.type || data.enquiryType || "general").toUpperCase();
    var sourcePage = cleanText(data.sourcePage || "/");
    var message = cleanText(data.message || data.notes || "");

    // 5. Category-specific extraction
    // Mobile Handsets
    var mobileBrand = cleanText(data.mobile_brand || data.brand || "");
    var mobileModel = cleanText(data.mobile_model || data.model || data.itemTitle || "");
    var mobileVariant = cleanText(data.mobile_variant || data.variant || data.storage || "");
    var mobileColor = cleanText(data.mobile_color || data.color || "");
    var mobileQuantity = cleanText(data.mobile_quantity || data.quantity || (enquiryType === "MOBILE" ? "1" : ""));

    // Utility Bills
    var utilityService = cleanText(data.utility_service || data.serviceTitle || (enquiryType === "UTILITY" ? (data.itemTitle || "Bill Clearance") : ""));
    var utilityBiller = cleanText(data.utility_biller || data.biller || data.brand || "");
    var utilityConsumerNumber = cleanText(data.utility_consumer_number || data.consumerNumber || "");

    // Gift Cards
    var giftCardBrand = cleanText(data.gift_card_brand || data.giftCardBrand || (enquiryType === "GIFTCARD" ? (data.itemTitle || "") : ""));
    var giftCardAmount = cleanText(data.gift_card_amount || data.amount || "");
    var giftCardQuantity = cleanText(data.gift_card_quantity || data.quantity || (enquiryType === "GIFTCARD" ? "1" : ""));

    // Service Title / Item summary
    var itemTitle = mobileModel || utilityService || giftCardBrand || cleanText(data.itemTitle || "Balaji Mobile Service");

    // 6. Append Row to Google Sheet
    sheet.appendRow([
      reference,
      istDateStr,
      enquiryType,
      customerName,
      customerPhone,
      email,
      businessName,
      itemTitle,
      mobileBrand,
      mobileModel,
      mobileVariant,
      mobileColor,
      mobileQuantity,
      utilityService,
      utilityBiller,
      utilityConsumerNumber,
      giftCardBrand,
      giftCardAmount,
      giftCardQuantity,
      message,
      sourcePage,
      "New" // Lead Status
    ]);

    // 7. Dispatch HTML Email Notification to belhekarsakshi@gmail.com
    sendEmailAlert({
      reference: reference,
      istDateStr: istDateStr,
      enquiryType: enquiryType,
      customerName: customerName,
      customerPhone: customerPhone,
      email: email,
      businessName: businessName,
      itemTitle: itemTitle,
      mobileBrand: mobileBrand,
      mobileModel: mobileModel,
      mobileVariant: mobileVariant,
      mobileColor: mobileColor,
      mobileQuantity: mobileQuantity,
      utilityService: utilityService,
      utilityBiller: utilityBiller,
      utilityConsumerNumber: utilityConsumerNumber,
      giftCardBrand: giftCardBrand,
      giftCardAmount: giftCardAmount,
      giftCardQuantity: giftCardQuantity,
      message: message,
      sourcePage: sourcePage
    });

    // 8. Return success response
    return jsonResponse({
      ok: true,
      success: true,
      reference: reference,
      message: "Enquiry successfully logged and dispatched to " + RECIPIENT_EMAIL
    });

  } catch (error) {
    Logger.log("Error in doPost: " + error.toString());
    return jsonResponse({
      ok: false,
      success: false,
      error: error.toString()
    });
  }
}

/**
 * Handle HTTP GET (browser health check)
 */
function doGet(e) {
  return jsonResponse({
    ok: true,
    service: "Balaji Mobile Google Apps Script Lead Webhook",
    recipient: RECIPIENT_EMAIL,
    brand: BRAND_NAME,
    status: "active",
    timestamp: new Date().toISOString()
  });
}

/**
 * Sends Balaji Mobile HTML notification email to belhekarsakshi@gmail.com
 */
function sendEmailAlert(d) {
  var subject = "[" + BRAND_NAME + " Lead] " + d.enquiryType + " - " + d.itemTitle + " - " + d.customerName + " (" + d.reference + ")";

  // Action links
  var phoneClean = d.customerPhone.replace(/[^0-9]/g, "");
  var callUrl = "tel:+91" + phoneClean;
  var waUrl = "https://wa.me/91" + phoneClean + "?text=" + encodeURIComponent("Hello " + d.customerName + ", thank you for contacting Balaji Mobile regarding " + d.itemTitle + " [Ref: " + d.reference + "]. How can we assist you today?");
  var replyMailUrl = d.email ? ("mailto:" + d.email + "?subject=" + encodeURIComponent("Re: Your Balaji Mobile Enquiry [" + d.reference + "]")) : "";

  // Mobile Handset specific rows
  var mobileRows = "";
  if (d.mobileModel || d.mobileBrand) {
    mobileRows =
      '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600; width: 35%;">Handset Model</td><td style="padding: 9px 12px; color: #1C1B1F; font-weight: 700;">' + escapeHtml(d.mobileModel || 'Not specified') + ' (' + escapeHtml(d.mobileBrand || 'Any Brand') + ')</td></tr>' +
      (d.mobileVariant ? '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600;">Storage / RAM</td><td style="padding: 9px 12px; color: #1C1B1F; font-weight: 600;">' + escapeHtml(d.mobileVariant) + '</td></tr>' : '') +
      (d.mobileColor ? '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600;">Color Preference</td><td style="padding: 9px 12px; color: #1C1B1F;">' + escapeHtml(d.mobileColor) + '</td></tr>' : '') +
      (d.mobileQuantity ? '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600;">Quantity Needed</td><td style="padding: 9px 12px; color: #1C1B1F; font-weight: 700;">' + escapeHtml(d.mobileQuantity) + ' Unit(s)</td></tr>' : '');
  }

  // Utility Bill specific rows
  var utilityRows = "";
  if (d.utilityService || d.utilityConsumerNumber) {
    utilityRows =
      '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600; width: 35%;">Utility Category</td><td style="padding: 9px 12px; color: #B8122A; font-weight: 700;">' + escapeHtml(d.utilityService || 'Utility Bill') + '</td></tr>' +
      (d.utilityBiller ? '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600;">Biller / Board</td><td style="padding: 9px 12px; color: #1C1B1F; font-weight: 600;">' + escapeHtml(d.utilityBiller) + '</td></tr>' : '') +
      (d.utilityConsumerNumber ? '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600;">Consumer / Bill ID</td><td style="padding: 9px 12px; color: #1C1B1F; font-weight: 700; font-family: monospace;">' + escapeHtml(d.utilityConsumerNumber) + '</td></tr>' : '');
  }

  // Gift Card specific rows
  var giftCardRows = "";
  if (d.giftCardBrand || d.giftCardAmount) {
    giftCardRows =
      '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600; width: 35%;">Brand Voucher</td><td style="padding: 9px 12px; color: #1C1B1F; font-weight: 700;">' + escapeHtml(d.giftCardBrand) + '</td></tr>' +
      (d.giftCardAmount ? '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600;">Voucher Value</td><td style="padding: 9px 12px; color: #B8122A; font-weight: 700;">₹' + escapeHtml(d.giftCardAmount) + '</td></tr>' : '') +
      (d.giftCardQuantity ? '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600;">Quantity</td><td style="padding: 9px 12px; color: #1C1B1F;">' + escapeHtml(d.giftCardQuantity) + '</td></tr>' : '');
  }

  // Customer Note row
  var messageRow = d.message ? '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600; vertical-align: top;">Customer Note</td><td style="padding: 10px 12px; color: #1C1B1F; background: #F3EEE6; border-radius: 6px;">' + escapeHtml(d.message) + '</td></tr>' : '';

  // Business Name row
  var businessRow = d.businessName ? '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600;">Shop / Business</td><td style="padding: 9px 12px; color: #1C1B1F; font-weight: 600;">' + escapeHtml(d.businessName) + '</td></tr>' : '';

  // HTML Email Body
  var htmlBody =
    '<!DOCTYPE html>' +
    '<html><head><meta charset="utf-8"></head>' +
    '<body style="margin: 0; padding: 20px; background-color: #FAF7F2; font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Arial, sans-serif; color: #1C1B1F; line-height: 1.5;">' +
      '<table width="100%" border="0" cellpadding="0" cellspacing="0" style="max-width: 620px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; border: 1px solid #E7DED0; overflow: hidden; box-shadow: 0 10px 30px rgba(184, 18, 42, 0.08);">' +
        // Crimson Header
        '<tr>' +
          '<td style="background: linear-gradient(135deg, #B8122A 0%, #9A0F22 100%); padding: 26px 30px; color: #FFFFFF;">' +
            '<table width="100%" border="0" cellpadding="0" cellspacing="0">' +
              '<tr>' +
                '<td>' +
                  '<div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; opacity: 0.9; margin-bottom: 4px;">' + BRAND_NAME + ' · Lead Alert</div>' +
                  '<h1 style="margin: 0; font-size: 22px; font-weight: 700; color: #FFFFFF;">New Customer Enquiry</h1>' +
                '</td>' +
                '<td align="right">' +
                  '<div style="background: rgba(255, 255, 255, 0.2); border-radius: 999px; padding: 6px 14px; font-size: 13px; font-weight: 700; letter-spacing: 0.5px;">' + d.reference + '</div>' +
                '</td>' +
              '</tr>' +
            '</table>' +
          '</td>' +
        '</tr>' +

        // Main Body
        '<tr>' +
          '<td style="padding: 26px 30px;">' +
            '<div style="background: #FFF8F8; border-left: 4px solid #B8122A; padding: 12px 16px; border-radius: 0 8px 8px 0; margin-bottom: 22px;">' +
              '<p style="margin: 0; font-size: 13.5px; color: #3F3D45;">' +
                'Received on <strong>' + d.istDateStr + ' IST</strong> &middot; Category: <strong style="color: #B8122A;">' + d.enquiryType + '</strong>' +
              '</p>' +
            '</div>' +

            // Customer Details
            '<h3 style="font-size: 13px; color: #B8122A; text-transform: uppercase; letter-spacing: 0.6px; margin: 18px 0 10px; border-bottom: 2px solid #F3EEE6; padding-bottom: 6px;">1. Customer Details</h3>' +
            '<table width="100%" border="0" cellpadding="0" cellspacing="0" style="font-size: 14px; border-collapse: collapse; margin-bottom: 18px;">' +
              '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600; width: 35%;">Customer Name</td><td style="padding: 9px 12px; color: #1C1B1F; font-weight: 700;">' + escapeHtml(d.customerName) + '</td></tr>' +
              '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600;">Mobile Number</td><td style="padding: 9px 12px; color: #1C1B1F; font-weight: 700;"><a href="' + callUrl + '" style="color: #B8122A; text-decoration: none;">+91 ' + escapeHtml(d.customerPhone) + '</a></td></tr>' +
              (d.email ? '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600;">Email Address</td><td style="padding: 9px 12px; color: #1C1B1F;"><a href="mailto:' + escapeHtml(d.email) + '" style="color: #B8122A; text-decoration: none;">' + escapeHtml(d.email) + '</a></td></tr>' : '') +
              businessRow +
            '</table>' +

            // Enquiry Specifics
            '<h3 style="font-size: 13px; color: #B8122A; text-transform: uppercase; letter-spacing: 0.6px; margin: 18px 0 10px; border-bottom: 2px solid #F3EEE6; padding-bottom: 6px;">2. Item &amp; Service Details</h3>' +
            '<table width="100%" border="0" cellpadding="0" cellspacing="0" style="font-size: 14px; border-collapse: collapse;">' +
              '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600; width: 35%;">Requested Item / Service</td><td style="padding: 9px 12px; color: #B8122A; font-weight: 700;">' + escapeHtml(d.itemTitle) + '</td></tr>' +
              mobileRows +
              utilityRows +
              giftCardRows +
              messageRow +
              '<tr><td style="padding: 9px 12px; color: #5F5B66; font-weight: 600;">Page Source</td><td style="padding: 9px 12px; color: #5F5B66;">' + escapeHtml(d.sourcePage) + '</td></tr>' +
            '</table>' +

            // Instant Customer Response Buttons
            '<div style="margin-top: 26px; padding: 18px; background: #FAF7F2; border: 1px solid #E7DED0; border-radius: 12px; text-align: center;">' +
              '<div style="font-size: 11px; text-transform: uppercase; color: #5F5B66; font-weight: 700; letter-spacing: 0.8px; margin-bottom: 12px;">Direct Customer Follow-up</div>' +
              '<a href="' + waUrl + '" target="_blank" style="display: inline-block; background: #16803C; color: #FFFFFF; font-weight: 700; font-size: 13.5px; text-decoration: none; padding: 10px 20px; border-radius: 999px; margin-right: 8px; margin-bottom: 8px;">WhatsApp Chat &rarr;</a>' +
              '<a href="' + callUrl + '" style="display: inline-block; background: #B8122A; color: #FFFFFF; font-weight: 700; font-size: 13.5px; text-decoration: none; padding: 10px 20px; border-radius: 999px; margin-right: 8px; margin-bottom: 8px;">Call +91 ' + escapeHtml(d.customerPhone) + '</a>' +
              (replyMailUrl ? '<a href="' + replyMailUrl + '" style="display: inline-block; background: #FFFFFF; color: #1C1B1F; border: 1px solid #CFC4B2; font-weight: 600; font-size: 13.5px; text-decoration: none; padding: 9px 18px; border-radius: 999px;">Reply Email</a>' : '') +
            '</div>' +
          '</td>' +
        '</tr>' +

        // Footer
        '<tr>' +
          '<td style="background: #1C1B1F; color: #E7DED0; padding: 18px 26px; text-align: center; font-size: 12px;">' +
            '<p style="margin: 0 0 4px;">Logged to Google Sheet and delivered to <strong>' + RECIPIENT_EMAIL + '</strong>.</p>' +
            '<p style="margin: 0; color: #8F8B96;">' + BRAND_NAME + ' · ' + STORE_LOCATION + ' · Helpline: ' + STORE_PHONE + '</p>' +
          '</td>' +
        '</tr>' +
      '</table>' +
    '</body></html>';

  // Plain Text Version
  var plainBody =
    "[" + BRAND_NAME + "] NEW CUSTOMER ENQUIRY\n" +
    "Reference: " + d.reference + "\n" +
    "Timestamp: " + d.istDateStr + " IST\n" +
    "Category: " + d.enquiryType + "\n\n" +
    "--- CUSTOMER DETAILS ---\n" +
    "Name: " + d.customerName + "\n" +
    "Mobile: +91 " + d.customerPhone + "\n" +
    (d.email ? ("Email: " + d.email + "\n") : "") +
    (d.businessName ? ("Shop / Business: " + d.businessName + "\n") : "") +
    "\n--- ENQUIRY DETAILS ---\n" +
    "Item / Service: " + d.itemTitle + "\n" +
    (d.mobileModel ? ("Model: " + d.mobileModel + " (" + d.mobileBrand + ")\nStorage/RAM: " + d.mobileVariant + "\nColor: " + d.mobileColor + "\nQuantity: " + d.mobileQuantity + "\n") : "") +
    (d.utilityService ? ("Utility: " + d.utilityService + "\nBiller: " + d.utilityBiller + "\nConsumer ID: " + d.utilityConsumerNumber + "\n") : "") +
    (d.giftCardBrand ? ("Gift Card: " + d.giftCardBrand + "\nAmount: Rs." + d.giftCardAmount + "\nQuantity: " + d.giftCardQuantity + "\n") : "") +
    (d.message ? ("Note: " + d.message + "\n") : "") +
    "\nDirect WhatsApp: " + waUrl + "\n" +
    "Direct Call: " + callUrl + "\n";

  // Dispatch via Google MailApp
  MailApp.sendEmail({
    to: RECIPIENT_EMAIL,
    replyTo: d.email || RECIPIENT_EMAIL,
    subject: subject,
    body: plainBody,
    htmlBody: htmlBody,
    name: BRAND_NAME + " Notifications"
  });
}

/**
 * Initializes or fetches the Google Sheet tab with formatted headers
 */
function getOrCreateSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_TAB_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_TAB_NAME);
  }

  // Create and style headers if tab is newly created
  if (sheet.getLastRow() === 0) {
    var headers = [
      "Reference", "Timestamp (IST)", "Category", "Customer Name", "Mobile (+91)", "Email",
      "Shop / Business", "Item / Service Title", "Mobile Brand", "Handset Model", "Storage & RAM",
      "Handset Color", "Quantity", "Utility Service", "Biller / Board", "Consumer ID / Account No",
      "Gift Card Brand", "Card Amount", "Voucher Qty", "Customer Note", "Source Page", "Status"
    ];
    sheet.appendRow(headers);

    // Style Header Row (Crimson theme #B8122A)
    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setBackground("#B8122A");
    headerRange.setFontColor("#FFFFFF");
    headerRange.setFontWeight("bold");
    sheet.setFrozenRows(1);
  }

  return sheet;
}

/**
 * Helper: Return JSON response
 */
function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Helper: Clean text
 */
function cleanText(val) {
  if (val === undefined || val === null) return "";
  return String(val).trim();
}

/**
 * Helper: HTML escaping
 */
function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Helper: Parse URL encoded string
 */
function parseQueryString(str) {
  var out = {};
  if (!str) return out;
  var pairs = str.split("&");
  for (var i = 0; i < pairs.length; i++) {
    var pair = pairs[i].split("=");
    var key = decodeURIComponent(pair[0] || "");
    var val = decodeURIComponent(pair[1] || "");
    if (key) out[key] = val;
  }
  return out;
}

