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

// In-Memory Lead Store with sequential reference counter for Phase 2
const enquiriesStore = [];
let nextRefSequence = 1001;

function generateReference(type) {
  const prefixMap = {
    mobile: 'BM-MOB',
    utility: 'BM-UTL',
    voucher: 'BM-GC',
    general: 'BM-GEN'
  };
  const prefix = prefixMap[type] || 'BM-REQ';
  const ref = `${prefix}-${nextRefSequence}`;
  nextRefSequence++;
  return ref;
}

const app = express();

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
        upgradeInsecureRequests: []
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
    service: 'Balaji Mobile Core'
  });
});

// Home Page
app.get('/', (req, res) => {
  res.render('public/home', {
    pageTitle: `${businessConfig.brandName} | Handsets, Screen Glass, Utilities & Gifting`,
    metaDescription: 'Authorised retail store for new 5G smartphones, screen replacement glass, fancy phone covers, utility bill payments, and digital brand gift cards in Maur Mandi.',
    featuredPhones: phonesData.slice(0, 4),
    totalPhonesCount: phonesData.length,
    services: servicesData.slice(0, 6),
    vouchers: vouchersData.slice(0, 4)
  });
});

// Mobile Catalog Page (/mobile)
app.get('/mobile', (req, res) => {
  const brands = ['All', ...new Set(phonesData.map(p => p.brand))];
  res.render('public/mobile', {
    pageTitle: `Mobile Phones (All Brands) | ${businessConfig.brandName}`,
    metaDescription: 'Explore the latest 5G smartphones across Apple, Samsung, OnePlus, Vivo, Oppo, Realme, and Xiaomi at Balaji Mobile, Maur Mandi.',
    phones: phonesData,
    brands
  });
});

// Utility Bill Services Page (/utilities)
app.get('/utilities', (req, res) => {
  res.render('public/utilities', {
    pageTitle: `Utility Bill Payment Services | ${businessConfig.brandName}`,
    metaDescription: 'Instant electricity, water, piped gas, mobile recharge, and DTH bill payment settlements with official receipts at Balaji Mobile.',
    services: servicesData
  });
});

// Gift Cards & Vouchers Page (/gift-cards)
app.get('/gift-cards', (req, res) => {
  const categories = ['All', 'E-Commerce', 'Food & Dining', 'Electronics & Retail', 'Fashion', 'Entertainment'];
  res.render('public/gift-cards', {
    pageTitle: `Gift Cards & Brand Vouchers | ${businessConfig.brandName}`,
    metaDescription: 'Digital vouchers and gift cards for Amazon, Flipkart, Croma, Zomato, Swiggy, and Myntra. Retail and corporate orders available.',
    vouchers: vouchersData,
    categories
  });
});

// Contact Page (/contact)
app.get('/contact', (req, res) => {
  res.render('public/contact', {
    pageTitle: `Contact Store & Customer Desk | ${businessConfig.brandName}`,
    metaDescription: 'Visit Balaji Mobile at Bus Stand Road, Near Darshan Diary, Maur Mandi. Call 94170-24178 for handset bookings and inquiries.'
  });
});

// Unified Enquiry API Endpoint (POST /api/enquiries)
app.post('/api/enquiries', (req, res) => {
  const { customerName, customerPhone, type = 'general' } = req.body;

  if (!customerName || customerName.trim().length < 2) {
    return res.status(400).json({ success: false, message: 'Please provide a valid full name.' });
  }

  const phoneClean = (customerPhone || '').replace(/\D/g, '');
  if (phoneClean.length !== 10) {
    return res.status(400).json({ success: false, message: 'Please provide a valid 10-digit mobile number.' });
  }

  const reference = generateReference(type);
  const enquiryRecord = {
    id: enquiriesStore.length + 1,
    reference,
    type,
    customerName: customerName.trim(),
    customerPhone: phoneClean,
    itemTitle: req.body.itemTitle || '',
    brand: req.body.brand || '',
    variant: req.body.variant || '',
    color: req.body.color || '',
    deliveryPreference: req.body.deliveryPreference || 'store_pickup',
    consumerNumber: req.body.consumerNumber || '',
    denomination: req.body.denomination || '',
    quantity: req.body.quantity || 1,
    message: req.body.message || '',
    status: 'new',
    createdAt: new Date().toISOString()
  };

  enquiriesStore.push(enquiryRecord);
  console.log(`[Enquiry Logged] ${reference} - ${customerName} (${phoneClean}) - Type: ${type}`);

  return res.status(201).json({
    success: true,
    reference,
    message: 'Your enquiry has been received. Our team will contact you shortly.',
    data: {
      reference,
      status: 'new'
    }
  });
});

// Placeholder Pages (Policy & B2B Portal)
const placeholderPages = {
  '/privacy-policy': {
    title: 'Privacy Policy',
    description: 'Our customer data protection and privacy terms are being finalized.'
  },
  '/refund-policy': {
    title: 'Refund & Cancellation Policy',
    description: 'Customer and retailer settlement guidelines are being updated.'
  },
  '/terms': {
    title: 'Terms & Conditions',
    description: 'Service terms for customers, merchants, and retail partners are being drafted.'
  },
  '/retailer/login': {
    title: 'Retailer & Merchant Portal',
    description: 'Dedicated B2B virtual wallet, bill payment submission, and ledger access. Portal opening soon.'
  }
};

Object.entries(placeholderPages).forEach(([routePath, info]) => {
  app.get(routePath, (req, res) => {
    res.render('public/coming-soon', {
      pageTitle: `${info.title} | ${businessConfig.brandName}`,
      metaDescription: info.description,
      title: info.title,
      description: info.description,
      routePath
    });
  });
});

// Styleguide (Available in non-production environments only)
app.get('/dev/styleguide', (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).render('public/coming-soon', {
      pageTitle: `404 Not Found | ${businessConfig.brandName}`,
      metaDescription: 'Page not found.',
      title: '404 - Page Not Found',
      description: 'The requested page does not exist or has been moved.',
      routePath: '/404'
    });
  }
  res.render('dev/styleguide', {
    pageTitle: `Design System Styleguide (Direction A) | ${businessConfig.brandName}`,
    metaDescription: 'Internal design system and component showcase for Balaji Mobile.'
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).render('public/coming-soon', {
    pageTitle: `404 Not Found | ${businessConfig.brandName}`,
    metaDescription: 'Page not found.',
    title: '404 - Page Not Found',
    description: 'The requested resource could not be found.',
    routePath: req.path
  });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error('[Error]', err);
  res.status(500).render('public/coming-soon', {
    pageTitle: `500 Server Error | ${businessConfig.brandName}`,
    metaDescription: 'Internal Server Error.',
    title: '500 - Server Error',
    description: 'An unexpected error occurred. Please try again later.',
    routePath: req.path
  });
});

module.exports = app;
