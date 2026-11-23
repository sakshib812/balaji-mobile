# Balaji Mobile - Production Deployment & Operations Runbook

**Brand:** Balaji Mobile  
**Legal Entity:** M/s. Shri Bala Ji Mobile  
**Location:** Bus Stand Road, Near Darshan Diary, Maur Mandi (BTI), Punjab  
**Helpline:** +91 94170-24178  

---

## 1. System Overview
The Balaji Mobile web platform is a unified e-commerce showcase, utility bill payment hub, brand gift voucher center, B2B merchant virtual wallet portal, and gift card balance verification software.

### Key Technical Characteristics
- **Runtime:** Node.js v20+ / v22+
- **Architecture:** Express.js + EJS templating + native Node.js SQLite (`node:sqlite`)
- **Database Engine:** SQLite in WAL (Write-Ahead Logging) mode with foreign keys enabled
- **Security:** Helmet CSP (self-contained, no external script CDNs), HTTP-only signed session cookies, bcrypt password hashing
- **Styling:** Design System Direction A (*Electric Sapphire & Titanium*), custom responsive grid with zero external font/icon CDN dependencies

---

## 2. Directory Structure
```
balaji-mobile/
├── data/
│   ├── business.json         # Master business profile (name, phone, address, services)
│   ├── phones.json           # Mobile handsets catalog (12 models across 7 brands)
│   ├── services.json         # Utility services directory (8 utility categories)
│   ├── vouchers.json         # Gift cards catalog (8 brands)
│   └── balaji.sqlite         # Production SQLite database (created automatically)
├── db/
│   ├── schema.sql            # Full relational schema (users, enquiries, retailers, txns)
│   └── database.js           # DatabaseSync DAL with transactions and seed scripts
├── docs/
│   ├── deployment-guide.md   # This production runbook
│   ├── phase-1-report.md     # Design tokens and shared layouts
│   ├── phase-2-report.md     # Customer catalog and enquiry modal
│   ├── phase-3-report.md     # Lead pipeline and Admin panel
│   ├── phase-4-report.md     # B2B Retailer & Merchant portal
│   ├── phase-5-report.md     # Gift card balance verification tool
│   └── screenshots/          # Full-fidelity Puppeteer visual audit captures
├── public/
│   ├── css/                  # tokens.css, base.css, components.css, motion.css, portal.css
│   ├── js/                   # catalog.js, motion.js
│   └── images/               # brand/logo.svg, category icons
├── server/
│   ├── app.js                # Express app initialization & middleware stack
│   ├── server.js             # HTTP listener entrypoint
│   ├── middlewares/auth.js   # Admin & Retailer session guards
│   ├── routes/               # admin.routes.js, portal.routes.js, giftcard.routes.js
│   └── services/             # email.service.js (SMTP dispatch + outbox fallback)
├── views/
│   ├── layouts/base.ejs      # Master HTML5 layout
│   ├── partials/             # header.ejs, footer.ejs, notice.ejs, enquiry-modal.ejs
│   ├── public/               # home, mobile, utilities, gift-cards, contact, policy pages, 404, 500
│   ├── portal/               # B2B retailer login, dashboard, bill-pay, transactions, wallet, receipt
│   ├── tools/                # gift-card-balance.ejs (Single check + bulk Excel batch tool)
│   └── admin/                # enquiries, retailers, transactions, commissions, gift-cards
└── tests/                    # 38 passing unit and integration tests
```

---

## 3. Environment Configuration
Create a `.env` file in the root directory:
```bash
# Server Port
PORT=3000

# Environment Mode
NODE_ENV=production

# Session Secret (Replace with a cryptographically random 64-char string)
SESSION_SECRET=c8d9e2f4a1b0c3d5e7f9a2b4c6d8e0f2a4b6c8d0e2f4a6b8c0d2e4f6a8b0c2d4

# Optional: SMTP Server Settings for Customer Notification Emails
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=balajimobile.maurmandi@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="Balaji Mobile Store <noreply@balajimobile.com>"
ADMIN_NOTIFICATION_EMAIL=balajimobile.maurmandi@gmail.com
```

---

## 4. Production Installation & Deployment

### Step A: Clone & Install Dependencies
```bash
cd /var/www/balaji-mobile
npm ci --only=production
```

### Step B: Run Automated Verification Suite
```bash
npm test
```
*Confirms that all 38 test suites pass before booting the application.*

### Step C: Process Management (PM2)
```bash
# Install PM2 globally if not present
npm install -g pm2

# Start the server with cluster mode
pm2 start server/server.js --name "balaji-mobile" -i 1 --max-memory-restart 300M

# Save PM2 process list to boot on server restart
pm2 save
pm2 startup
```

### Step D: Reverse Proxy (Nginx Configuration)
```nginx
server {
    listen 80;
    server_name balajimobile.com www.balajimobile.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name balajimobile.com www.balajimobile.com;

    ssl_certificate /etc/letsencrypt/live/balajimobile.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/balajimobile.com/privkey.pem;

    client_max_body_size 10M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location ~* \.(css|js|svg|png|jpg|webp|ico)$ {
        root /var/www/balaji-mobile/public;
        expires 30d;
        add_header Cache-Control "public, no-transform";
    }
}
```

---

## 5. Seed Credentials

### 1. Store Administrator Console (`/admin`)
- **URL:** `https://balajimobile.com/admin/login`
- **Username:** `admin`
- **Password:** `Admin@Balaji2026`
- **Capabilities:**
  - View & manage customer phone, utility, and voucher enquiries with status transitions.
  - Retailer partner wallet balance management (top-up credit & debit adjustments).
  - Bill payment transaction queue processing & receipt proof submission.
  - Category commission rate management.
  - Gift card query audit logs and batch inspection.

### 2. Retailer & Merchant Partner Portal (`/portal`)
- **URL:** `https://balajimobile.com/portal/login` (or `/retailer/login`)
- **Username:** `retailer1`
- **Password:** `Retailer@Balaji2026`
- **Store Name:** Maur Telecom & Pay Point (Maur Mandi)
- **Pre-loaded Virtual Float:** ₹15,000.00
- **Capabilities:**
  - Instant customer utility bill submission with real-time balance validation.
  - Live commission earnings preview and automatic settlement upon approval.
  - Downloadable transaction receipts (`/portal/transactions/:ref/receipt`).
  - Full financial passbook statement and CSV export.

---

## 6. Database Backup & Maintenance
The database is located at `data/balaji.sqlite`.
To take a zero-downtime hot backup:
```bash
# Using SQLite VACUUM INTO command
node -e "
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('./data/balaji.sqlite');
db.exec('VACUUM INTO \"./data/backup-' + Date.now() + '.sqlite\";');
console.log('Hot backup completed!');
"
```
Weekly crontab recommended for automated snapshot storage.
