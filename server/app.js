/**
 * Balaji Mobile - Express Application Initialization
 */

require('dotenv').config();
const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const helmet = require('helmet');
const businessConfig = require('../data/business.json');
const phonesData = require('../data/phones.json');
const servicesData = require('../data/services.json');
const vouchersData = require('../data/vouchers.json');
const giftCardsData = require('../data/giftCards');
const mobileBrandsData = require('../data/mobileBrands.json');
const emailService = require('./services/email.service');

const app = express();

// In-Memory Enquiry Reference Generator (BM-[TYPE]-[YEAR]-[NNNN])
let enquiryCounter = 1001;
function generateReference(type) {
  const prefixMap = {
    mobile: 'BM-MOB',
    utility: 'BM-UTL',
    voucher: 'BM-GC',
    general: 'BM-GEN'
  };
  const prefix = prefixMap[type] || 'BM-REQ';
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${enquiryCounter++}`;
}

// Security Headers via Helmet
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        scriptSrcAttr: ["'none'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        fontSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null
      }
    },
    crossOriginEmbedderPolicy: false
  })
);

// View Engine Setup (EJS + Express Layouts)
app.set('views', path.join(__dirname, '..', 'views'));
app.set('view engine', 'ejs');
app.use(expressLayouts);
app.set('layout', 'layouts/base');

// Prevent browser and proxy caching on dynamic HTML pages to ensure instantaneous UI updates
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.match(/\.(css|js|svg|png|jpg|jpeg|webp|ico|mp4|webm|woff2?|ttf|csv)$/i)) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
  }
  next();
});

// Static File Serving
app.use(express.static(path.join(__dirname, '..', 'public')));

// Parse form and JSON bodies
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Global template locals (business config, safe rendering helpers, current year)
app.use((req, res, next) => {
  res.locals.business = businessConfig;
  res.locals.currentYear = new Date().getFullYear();
  res.locals.currentPath = req.path;
  
  // Safe helper to check if a value is non-empty string or array
  res.locals.hasValue = (val) => {
    if (!val) return false;
    if (typeof val === 'string') return val.trim().length > 0;
    if (Array.isArray(val)) return val.length > 0;
    if (typeof val === 'object') return Object.keys(val).length > 0;
    return true;
  };

  // Helper to build formatted address list from non-empty fields
  res.locals.getAddressParts = () => {
    const addr = businessConfig.address || {};
    const parts = [];
    if (addr.line1 && addr.line1.trim()) parts.push(addr.line1.trim());
    if (addr.line2 && addr.line2.trim()) parts.push(addr.line2.trim());
    if (addr.area && addr.area.trim()) parts.push(addr.area.trim());
    if (addr.city && addr.city.trim()) parts.push(addr.city.trim());
    if (addr.state && addr.state.trim()) parts.push(addr.state.trim());
    if (addr.postalCode && addr.postalCode.trim()) parts.push(addr.postalCode.trim());
    return parts;
  };

  next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    service: 'श्री Bala Ji Mobile Core'
  });
});

// Home Page
app.get('/', (req, res) => {
  res.render('public/home', {
    pageTitle: `${businessConfig.brandName} | Handsets, Screen Glass, Utilities & Gifting`,
    metaDescription: 'Authorised retail store for new 5G smartphones, screen replacement glass, fancy phone covers, utility bill payments, and digital brand gift cards in Maur Mandi.',
    featuredPhones: phonesData.slice(0, 4),
    totalPhonesCount: phonesData.length,
    services: servicesData,
    vouchers: vouchersData.slice(0, 4),
    mobileBrands: mobileBrandsData
  });
});

// Mobile Catalog Page (/mobile)
app.get('/mobile', (req, res) => {
  const brandList = ['Apple', 'Samsung', 'OnePlus', 'Vivo', 'Realme', 'Xiaomi', 'Oppo'];
  const brands = ['All', ...brandList.filter(b => phonesData.some(p => p.brand === b))];

  // Group handsets by brand so each category's models are cleanly grouped together
  const groupedPhones = [...phonesData].sort((a, b) => {
    const idxA = brandList.indexOf(a.brand);
    const idxB = brandList.indexOf(b.brand);
    if (idxA !== -1 && idxB !== -1) {
      if (idxA !== idxB) return idxA - idxB;
      return a.model.localeCompare(b.model);
    }
    return a.brand.localeCompare(b.brand);
  });

  res.render('public/mobile', {
    pageTitle: `Mobile Phones (All Brands) | ${businessConfig.brandName}`,
    metaDescription: 'Explore the latest 5G smartphones across Apple, Samsung, OnePlus, Vivo, Oppo, Realme, and Xiaomi at श्री Bala Ji Mobile, Maur Mandi.',
    phones: groupedPhones,
    brands
  });
});

// Dedicated B2B Product Enquiry Page (/enquiry)
app.get('/enquiry', (req, res) => {
  const { id, type = 'mobile' } = req.query;
  const selectedPhone = id ? phonesData.find(p => p.id === id || p.slug === id) : null;
  res.render('public/enquiry', {
    pageTitle: `B2B Product Enquiry | ${businessConfig.brandName}`,
    metaDescription: 'Direct B2B wholesale and retail enquiry for 5G smartphones, utility payments, and gift cards at श्री Bala Ji Mobile, Maur Mandi.',
    phones: phonesData,
    selectedPhone,
    initialType: type
  });
});

// Utility Bill Services Page (/utilities)
app.get('/utilities', (req, res) => {
  res.render('public/utilities', {
    pageTitle: `Utility Bill Payment Services | ${businessConfig.brandName}`,
    metaDescription: 'Instant electricity, water, piped gas, mobile recharge, and DTH bill payment settlements with official receipts at श्री Bala Ji Mobile.',
    services: servicesData
  });
});

// Services Section Anchor Alias (/services -> /#services)
app.get('/services', (req, res) => {
  res.redirect('/#services');
});

// Brands Section Anchor Alias (/brands -> /#brands)
app.get('/brands', (req, res) => {
  res.redirect('/#brands');
});

app.get('/faq', (req, res) => {
  res.redirect('/#faq');
});

// Gift Cards & Vouchers Catalog Page (/gift-cards)
app.get('/gift-cards', (req, res) => {
  const { category = 'all' } = req.query;
  res.render('public/gift-cards', {
    pageTitle: `Gift Cards & Brand Vouchers | ${businessConfig.brandName}`,
    metaDescription: 'Digital vouchers and gift cards for Amazon, Flipkart, Croma, Zomato, Swiggy, and Myntra. Retail and corporate orders available.',
    giftCards: giftCardsData,
    vouchers: vouchersData,
    categories: giftCardsData.categories,
    activeCategory: category
  });
});

// Gift Card Detail Page (/gift-cards/:slug)
app.get('/gift-cards/:slug', (req, res) => {
  const { slug } = req.params;
  const cleanSlug = String(slug || '').toLowerCase();
  let matchedCard = giftCardsData.find(c => c.slug === cleanSlug || c.id === cleanSlug);
  if (!matchedCard && cleanSlug === 'amazon') {
    matchedCard = giftCardsData.find(c => c.slug === 'amazon-pay-gift-card');
  }
  if (!matchedCard) {
    matchedCard = giftCardsData.find(c => c.slug.toLowerCase().includes(cleanSlug) || cleanSlug.includes(c.slug.toLowerCase()));
  }

  if (!matchedCard) {
    return res.status(404).render('public/404', {
      pageTitle: `Gift Card Not Found | ${businessConfig.brandName}`,
      metaDescription: 'The requested brand gift card could not be found.',
      routePath: req.path
    });
  }

  const moreCards = giftCardsData.filter(c => c.slug !== matchedCard.slug && c.categorySlug === matchedCard.categorySlug).slice(0, 6);

  res.render('public/gift-card-detail', {
    pageTitle: `${matchedCard.name} Gift Card | ${businessConfig.brandName}`,
    metaDescription: `Buy ${matchedCard.name} digital gift card and brand vouchers with instant electronic delivery at ${businessConfig.brandName}.`,
    giftCard: matchedCard,
    moreCards
  });
});

// Contact Page (/contact)
app.get('/contact', (req, res) => {
  res.render('public/contact', {
    pageTitle: `Contact Store & Customer Desk | ${businessConfig.brandName}`,
    metaDescription: 'Visit श्री Bala Ji Mobile at Bus Stand Road, Near Darshan Diary, Maur Mandi. Call 94170-24178 for handset bookings and inquiries.'
  });
});

// Unified Enquiry API Endpoint (POST /api/enquiries) - In-Memory & Email/Google Sheet Pipeline
app.post('/api/enquiries', async (req, res) => {
  const { customerName, customerPhone, type = 'general' } = req.body;

  if (!customerName || customerName.trim().length < 2) {
    return res.status(400).json({ success: false, message: 'Please provide a valid full name.' });
  }

  const phoneClean = (customerPhone || '').replace(/\D/g, '');
  if (phoneClean.length !== 10) {
    return res.status(400).json({ success: false, message: 'Please provide a valid 10-digit mobile number.' });
  }

  try {
    const reference = generateReference(type);
    const now = new Date().toISOString();

    const enquiryData = {
      reference,
      type,
      status: 'new',
      priority: req.body.priority || 'normal',
      customer_name: customerName.trim(),
      customer_phone: phoneClean,
      email: req.body.customerEmail || req.body.email || '',
      business_name: req.body.businessName || '',
      delivery_preference: req.body.deliveryPreference || 'store_pickup',
      mobile_brand: req.body.brand || req.body.mobile_brand || '',
      mobile_model: req.body.itemTitle || req.body.mobile_model || '',
      mobile_variant: req.body.variant || req.body.mobile_variant || '',
      mobile_color: req.body.color || req.body.mobile_color || '',
      mobile_quantity: parseInt(req.body.quantity || req.body.mobile_quantity || 1, 10),
      utility_service: req.body.serviceTitle || req.body.utility_service || '',
      utility_biller: req.body.billerName || req.body.utility_biller || '',
      utility_consumer_number: req.body.consumerNumber || req.body.utility_consumer_number || '',
      gift_card_brand: req.body.voucherBrand || req.body.gift_card_brand || '',
      gift_card_quantity: parseInt(req.body.quantity || req.body.gift_card_quantity || 1, 10),
      gift_card_amount: req.body.denomination ? parseFloat(req.body.denomination) : (req.body.gift_card_amount ? parseFloat(req.body.gift_card_amount) : null),
      message: req.body.message || req.body.notes || '',
      source_page: req.body.sourcePage || req.headers.referer || '/',
      created_at: now,
      updated_at: now
    };

    console.log(`[Lead Received] Reference: ${reference} - ${enquiryData.customer_name} (${enquiryData.customer_phone})`);

    // Dispatch email notification and Google Apps Script / Sheet integration
    emailService.dispatchEnquiryNotification(enquiryData).catch(err => {
      console.error('[Notification Dispatch Error]', err);
    });

    return res.status(201).json({
      success: true,
      reference,
      message: 'Your enquiry has been received. Our team will contact you shortly.',
      data: {
        reference,
        status: enquiryData.status
      }
    });
  } catch (err) {
    console.error('[Enquiry Error]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to process enquiry. Please try again or call us directly.'
    });
  }
});

// Policy & Legal Pages
app.get('/privacy-policy', (req, res) => {
  res.render('public/privacy-policy', {
    pageTitle: `Privacy Policy | ${businessConfig.brandName}`,
    metaDescription: `Privacy Policy and data protection terms for ${businessConfig.legalName} (${businessConfig.brandName}), Maur Mandi.`
  });
});

app.get('/refund-policy', (req, res) => {
  res.render('public/refund-policy', {
    pageTitle: `Refund & Cancellation Policy | ${businessConfig.brandName}`,
    metaDescription: `Refund, cancellation, and settlement guidelines for mobile handsets, utility bill payments, and gift vouchers at ${businessConfig.brandName}.`
  });
});

app.get('/terms', (req, res) => {
  res.render('public/terms', {
    pageTitle: `Terms & Conditions | ${businessConfig.brandName}`,
    metaDescription: `Terms and Conditions for retail purchases, utility services, and merchant operations at ${businessConfig.brandName}.`
  });
});

// Styleguide (Available in non-production environments only)
app.get('/dev/styleguide', (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).render('public/404', {
      pageTitle: `404 Not Found | ${businessConfig.brandName}`,
      metaDescription: 'Page not found.',
      routePath: '/dev/styleguide'
    });
  }
  res.render('dev/styleguide', {
    pageTitle: `Design System Styleguide (Direction A) | ${businessConfig.brandName}`,
    metaDescription: 'Internal design system and component showcase for श्री Bala Ji Mobile.'
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).render('public/404', {
    pageTitle: `404 Not Found | ${businessConfig.brandName}`,
    metaDescription: 'The requested page could not be found.',
    routePath: req.path
  });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error('[Error]', err);
  res.status(500).render('public/500', {
    pageTitle: `500 Server Error | ${businessConfig.brandName}`,
    metaDescription: 'Internal server error occurred.',
    routePath: req.path
  });
});

module.exports = app;
