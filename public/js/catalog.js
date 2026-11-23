/**
 * Balaji Mobile - Catalog Filtering & Interactive Enquiry Engine
 * Pure vanilla JavaScript with zero dependencies.
 */

(function () {
  'use strict';

  // =========================================================================
  // 1. Unified Enquiry Modal Controller
  // =========================================================================
  function initEnquiryModal() {
    const modal = document.getElementById('enquiry-modal');
    const form = document.getElementById('enquiry-form');
    const formView = document.getElementById('modal-form-view');
    const successView = document.getElementById('modal-success-view');
    const successRef = document.getElementById('modal-success-ref');
    const submitBtn = document.getElementById('enquiry-submit-btn');
    const submitError = document.getElementById('modal-submit-error');
    const submitErrorMsg = document.getElementById('modal-submit-error-msg');

    if (!modal || !form) return;

    // Open Modal from any element marked with [data-enquiry-trigger]
    document.addEventListener('click', function (e) {
      const trigger = e.target.closest('[data-enquiry-trigger]');
      if (!trigger) return;

      const type = trigger.getAttribute('data-type') || 'general';
      const title = trigger.getAttribute('data-title') || 'Balaji Mobile Service';
      const brand = trigger.getAttribute('data-brand') || '';
      const itemId = trigger.getAttribute('data-id') || '';

      // Reset Form State
      form.reset();
      formView.style.display = 'block';
      successView.style.display = 'none';
      submitError.style.display = 'none';
      submitBtn.disabled = false;
      submitBtn.innerText = 'Confirm & Request Callback';

      // Set Hidden Values
      document.getElementById('enquiry-type').value = type;
      document.getElementById('enquiry-item-id').value = itemId;
      document.getElementById('enquiry-item-title').value = title;
      document.getElementById('enquiry-brand').value = brand;

      // Update Modal Header & Banner
      const modalEyebrow = document.getElementById('modal-eyebrow');
      const modalTitle = document.getElementById('enquiry-modal-title');
      const bannerTitle = document.getElementById('modal-banner-title');
      const bannerSubtitle = document.getElementById('modal-banner-subtitle');

      bannerTitle.innerText = title;

      // Dynamic Section Toggles
      const mobileFields = document.getElementById('mobile-specific-fields');
      const utilityFields = document.getElementById('utility-specific-fields');
      const voucherFields = document.getElementById('voucher-specific-fields');

      mobileFields.style.display = 'none';
      utilityFields.style.display = 'none';
      voucherFields.style.display = 'none';

      if (type === 'mobile') {
        modalEyebrow.innerText = 'Smartphone Booking';
        modalTitle.innerText = 'Book ' + title;
        bannerSubtitle.innerText = 'Brand: ' + (brand || 'Handset') + ' · Store Pickup / Delivery';
        mobileFields.style.display = 'block';

        // Populate Variants
        const variantSelect = document.getElementById('modal-variant-select');
        variantSelect.innerHTML = '';
        let variants = [];
        try {
          variants = JSON.parse(trigger.getAttribute('data-variants') || '[]');
        } catch (err) {}
        if (variants.length > 0) {
          variants.forEach(function (v) {
            const opt = document.createElement('option');
            opt.value = v.storage + ' / ' + v.ram + ' (₹' + v.price.toLocaleString('en-IN') + ')';
            opt.innerText = v.storage + ' / ' + v.ram + ' - ₹' + v.price.toLocaleString('en-IN');
            variantSelect.appendChild(opt);
          });
        } else {
          variantSelect.innerHTML = '<option value="Standard">Standard Model</option>';
        }

        // Populate Colors
        const colorSelect = document.getElementById('modal-color-select');
        colorSelect.innerHTML = '';
        let colors = [];
        try {
          colors = JSON.parse(trigger.getAttribute('data-colors') || '[]');
        } catch (err) {}
        if (colors.length > 0) {
          colors.forEach(function (c) {
            const opt = document.createElement('option');
            opt.value = c;
            opt.innerText = c;
            colorSelect.appendChild(opt);
          });
        } else {
          colorSelect.innerHTML = '<option value="Default">Any Available Color</option>';
        }
      } else if (type === 'utility') {
        modalEyebrow.innerText = 'Utility Bill Settlement';
        modalTitle.innerText = title;
        bannerSubtitle.innerText = 'Provider: ' + (brand || 'National Biller') + ' · Instant Receipt';
        utilityFields.style.display = 'block';
      } else if (type === 'voucher') {
        modalEyebrow.innerText = 'Brand Gift Card';
        modalTitle.innerText = 'Order ' + title;
        bannerSubtitle.innerText = 'Instant Digital Voucher Delivery';
        voucherFields.style.display = 'block';

        // Populate Denominations
        const denomSelect = document.getElementById('modal-denomination-select');
        denomSelect.innerHTML = '';
        let denoms = [];
        try {
          denoms = JSON.parse(trigger.getAttribute('data-denominations') || '[]');
        } catch (err) {}
        if (denoms.length > 0) {
          denoms.forEach(function (d) {
            const opt = document.createElement('option');
            opt.value = d;
            opt.innerText = '₹' + d.toLocaleString('en-IN');
            denomSelect.appendChild(opt);
          });
        } else {
          denomSelect.innerHTML = '<option value="1000">₹1,000</option>';
        }
      } else {
        modalEyebrow.innerText = 'Customer Desk';
        modalTitle.innerText = 'General Store Enquiry';
        bannerSubtitle.innerText = 'Balaji Mobile Showroom · Maur Mandi';
      }

      // Show Modal
      if (typeof modal.showModal === 'function') {
        modal.showModal();
        modal._triggerElement = trigger;
      }
    });

    // Handle Form Submission
    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      const nameInput = document.getElementById('modal-customer-name');
      const phoneInput = document.getElementById('modal-customer-phone');
      const consentInput = document.getElementById('modal-consent');

      const nameError = document.getElementById('name-error');
      const phoneError = document.getElementById('phone-error');
      const consentError = document.getElementById('consent-error');

      // Clear Errors
      nameError.style.display = 'none';
      phoneError.style.display = 'none';
      consentError.style.display = 'none';
      submitError.style.display = 'none';

      let isValid = true;

      if (!nameInput.value || nameInput.value.trim().length < 2) {
        nameError.style.display = 'block';
        nameInput.focus();
        isValid = false;
      }

      const phoneClean = phoneInput.value.replace(/\D/g, '');
      if (phoneClean.length !== 10) {
        phoneError.style.display = 'block';
        if (isValid) phoneInput.focus();
        isValid = false;
      }

      if (!consentInput.checked) {
        consentError.style.display = 'block';
        isValid = false;
      }

      if (!isValid) return;

      // Submit Payload
      submitBtn.disabled = true;
      submitBtn.innerText = 'Transmitting Request...';

      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());

      try {
        const response = await fetch('/api/enquiries', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (response.ok && data.success) {
          formView.style.display = 'none';
          successView.style.display = 'block';
          successRef.innerText = data.reference || 'BM-REQ-SUCCESS';
        } else {
          throw new Error(data.message || 'Server returned an error.');
        }
      } catch (err) {
        submitBtn.disabled = false;
        submitBtn.innerText = 'Confirm & Request Callback';
        submitError.style.display = 'flex';
        submitErrorMsg.innerText = 'Unable to send enquiry right now. Please call us directly at 94170-24178.';
      }
    });
  }

  // =========================================================================
  // 2. Mobile Catalog Filter & Search Controller (/mobile)
  // =========================================================================
  function initMobileCatalog() {
    const catalogGrid = document.getElementById('mobile-catalog-grid');
    if (!catalogGrid) return;

    const brandButtons = document.querySelectorAll('[data-brand-filter]');
    const budgetSelect = document.getElementById('budget-filter');
    const sortSelect = document.getElementById('sort-filter');
    const searchInput = document.getElementById('catalog-search');
    const cards = Array.from(catalogGrid.querySelectorAll('.phone-card'));
    const emptyState = document.getElementById('catalog-empty-state');
    const countBadge = document.getElementById('catalog-count-badge');

    let activeBrand = 'all';

    function filterAndSortCards() {
      const searchTerm = (searchInput ? searchInput.value : '').toLowerCase().trim();
      const budgetValue = budgetSelect ? budgetSelect.value : 'all';
      const sortValue = sortSelect ? sortSelect.value : 'popular';

      let visibleCount = 0;

      cards.forEach(function (card) {
        const brand = card.getAttribute('data-brand') || '';
        const model = card.getAttribute('data-model') || '';
        const price = parseInt(card.getAttribute('data-price') || '0', 10);
        const text = (brand + ' ' + model).toLowerCase();

        // Brand Match
        const matchesBrand = activeBrand === 'all' || brand.toLowerCase() === activeBrand.toLowerCase();

        // Search Match
        const matchesSearch = !searchTerm || text.includes(searchTerm);

        // Budget Match
        let matchesBudget = true;
        if (budgetValue === 'under-20k') matchesBudget = price < 20000;
        else if (budgetValue === '20k-40k') matchesBudget = price >= 20000 && price <= 40000;
        else if (budgetValue === '40k-70k') matchesBudget = price >= 40000 && price <= 70000;
        else if (budgetValue === 'above-70k') matchesBudget = price > 70000;

        const isVisible = matchesBrand && matchesSearch && matchesBudget;
        card.style.display = isVisible ? 'flex' : 'none';
        if (isVisible) visibleCount++;
      });

      // Sorting
      const visibleCards = cards.filter(c => c.style.display !== 'none');
      if (sortValue === 'price-asc') {
        visibleCards.sort((a, b) => parseInt(a.getAttribute('data-price')) - parseInt(b.getAttribute('data-price')));
      } else if (sortValue === 'price-desc') {
        visibleCards.sort((a, b) => parseInt(b.getAttribute('data-price')) - parseInt(a.getAttribute('data-price')));
      }
      visibleCards.forEach(card => catalogGrid.appendChild(card));

      // Empty State & Count Badge
      if (emptyState) {
        emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
      }
      if (countBadge) {
        countBadge.innerText = visibleCount + ' Handsets Available';
      }
    }

    // Bind Brand Tabs
    brandButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        brandButtons.forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        activeBrand = btn.getAttribute('data-brand-filter');
        filterAndSortCards();
      });
    });

    if (budgetSelect) budgetSelect.addEventListener('change', filterAndSortCards);
    if (sortSelect) sortSelect.addEventListener('change', filterAndSortCards);
    if (searchInput) searchInput.addEventListener('input', filterAndSortCards);

    const resetBtn = document.getElementById('catalog-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (searchInput) searchInput.value = '';
        if (budgetSelect) budgetSelect.value = 'all';
        if (sortSelect) sortSelect.value = 'popular';
        const allBtn = document.querySelector('[data-brand-filter="all"]');
        if (allBtn) allBtn.click();
      });
    }
  }

  // =========================================================================
  // 3. Gift Cards Category Tabs Controller (/gift-cards)
  // =========================================================================
  function initVoucherCatalog() {
    const voucherGrid = document.getElementById('voucher-catalog-grid');
    if (!voucherGrid) return;

    const tabButtons = document.querySelectorAll('[data-voucher-tab]');
    const cards = voucherGrid.querySelectorAll('.voucher-card');

    tabButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        tabButtons.forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');

        const targetCat = btn.getAttribute('data-voucher-tab');
        cards.forEach(function (card) {
          const cardCat = card.getAttribute('data-category');
          if (targetCat === 'all' || cardCat === targetCat) {
            card.style.display = 'flex';
          } else {
            card.style.display = 'none';
          }
        });
      });
    });
  }

  // Initialize on DOM Ready
  document.addEventListener('DOMContentLoaded', function () {
    initEnquiryModal();
    initMobileCatalog();
    initVoucherCatalog();
  });
})();
