# How to Set Up Google Apps Script for Balaji Mobile Enquiries

This Google Apps Script enables automatic lead management and instant email notifications:
1. Every enquiry submitted on **Balaji Mobile** (Mobile Handsets, Utility Bills, Gift Cards, and Contact forms) is logged in real-time into your private **Google Sheet**.
2. A Crimson-branded HTML notification email is delivered directly to **`belhekarsakshi@gmail.com`**.
3. It features 1-click customer response buttons: **Call Customer**, **WhatsApp Chat**, and **Reply via Email**.

---

## Step 1: Create a Google Sheet

1. Open [Google Sheets](https://sheets.new) in your browser.
2. Name your spreadsheet: **`Balaji Mobile Leads`**.

---

## Step 2: Open Apps Script & Paste Code

1. In the Google Sheets top menu, click **Extensions** > **Apps Script**.
2. Delete any existing sample code inside the editor (e.g. `function myFunction() {}`).
3. Open [`Code.gs`](./Code.gs), copy the entire code, and paste it into the editor.
4. Click the **Save** icon (or press `Ctrl + S`).

---

## Step 3: Test & Authorize Access (Takes 30 Seconds)

1. In the Apps Script toolbar at the top, locate the function dropdown (it defaults to `doPost` or `testEmail`).
2. Select **`testEmail`** from the dropdown.
3. Click the **`Run`** button (the ▶ play icon).
4. Google will display an **"Authorization required"** dialog:
   - Click **Review permissions** (or **Authorize access**).
   - Select your Google Account: **`belhekarsakshi@gmail.com`**.
   - If you see *"Google hasn't verified this app"*, click the small link at the bottom left: **Advanced**.
   - Click **Go to Untitled project (unsafe)** *(this is safe because it is your own script)*.
   - Click **Allow**.
5. The script will run! Check your inbox at **`belhekarsakshi@gmail.com`**: you will receive an immediate verification email with store details.

---

## Step 4: Deploy as a Web App

1. In the top-right corner, click **Deploy** > **New deployment**.
2. Click the gear icon (⚙) next to *Select type* and select **Web app**.
3. Configure the deployment settings:
   - **Description:** `Balaji Mobile Form Submissions`
   - **Execute as:** **`Me (belhekarsakshi@gmail.com)`** *(Crucial)*
   - **Who has access:** **`Anyone`** *(Crucial: allows the website form to submit leads without requiring visitors to sign in to Google)*
4. Click **Deploy**.
5. Copy your **Web App URL**. It looks like:
   ```
   https://script.google.com/macros/s/AKfycbx.../exec
   ```

---

## Step 5: Connect URL to Balaji Mobile

Add your copied Web App URL to your website in either of two ways:

### Option A: In `.env` file (Backend Automatic Dispatch)
Open `.env` in the project root and set:
```env
GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/AKfycbx.../exec
SALES_NOTIFY_EMAIL=belhekarsakshi@gmail.com
```

### Option B: In Frontend (`public/js/catalog.js` / `public/js/contact-form.js`)
Set `window.BALAJI_GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbx.../exec";` to enable direct client-side synchronization.

---

## What Happens When a Customer Submits an Enquiry?
- **Google Sheet:** Automatically creates a new row under the **`Enquiries`** tab with all submitted details (Model, Biller, Consumer Number, Gift Card, Quantity, Phone, Customer Name).
- **Email Notification:** Sent to **`belhekarsakshi@gmail.com`** with one-click buttons to start a WhatsApp chat with the customer or call them immediately.

