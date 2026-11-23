/**
 * Balaji Mobile - Express Application Initialization
 */

require('dotenv').config();
const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const helmet = require('helmet');
const businessConfig = require('../data/business.json');

const app = express();

// Security Headers via Helmet
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"], // Allow inline theme/motion toggles & styleguide script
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

// Home Page Shell
app.get('/', (req, res) => {
  res.render('public/home', {
    pageTitle: `${businessConfig.brandName} | Official Retail & Utility Services`,
    metaDescription: 'Authorised retail store for new mobile phones, screen glass, premium mobile accessories, utility bill payments, and brand gift vouchers in Maur Mandi.'
  });
});

// Placeholder / Coming Soon Routes (Prevents 404 from nav & quick links)
const comingSoonPages = {
  '/mobile': {
    title: 'Mobile Phones (All Brands)',
    description: 'Explore the latest 5G smartphones across Apple, Samsung, OnePlus, Vivo, Oppo, Realme, and Xiaomi. Catalog launching soon.'
  },
  '/utilities': {
    title: 'Utility Bill Payment Services',
    description: 'Electricity, water, gas bills, mobile recharge, and DTH settlements. Service desk opening soon.'
  },
  '/gift-cards': {
    title: 'Gift Cards & Brand Vouchers',
    description: 'Instant digital vouchers for Amazon, Flipkart, Croma, and lifestyle brands. Catalogue launching soon.'
  },
  '/contact': {
    title: 'Contact Us',
    description: 'Reach Balaji Mobile customer care, check store location, and request a callback.'
  },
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

Object.entries(comingSoonPages).forEach(([routePath, info]) => {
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
