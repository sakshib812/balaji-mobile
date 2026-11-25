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

    // Close Modal on any [data-modal-close] click (Cancel button, (X) button, Done button)
    document.addEventListener('click', function (e) {
      const closeBtn = e.target.closest('[data-modal-close]');
      if (!closeBtn) return;
      e.preventDefault();
      if (typeof modal.close === 'function') {
        modal.close();
      }
    });

    // Close Modal on Backdrop Click
    modal.addEventListener('click', function (e) {
      if (e.target === modal && typeof modal.close === 'function') {
        modal.close();
      }
    });

    // Close Modal on Escape Key
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.open && typeof modal.close === 'function') {
        modal.close();
      }
    });

    // Open Modal from any element marked with [data-enquiry-trigger]
    document.addEventListener('click', function (e) {
      const trigger = e.target.closest('[data-enquiry-trigger]');
      if (!trigger) return;

      const type = trigger.getAttribute('data-type') || 'general';
      const title = trigger.getAttribute('data-title') || 'श्री Bala Ji Mobile Service';
      const brand = trigger.getAttribute('data-brand') || '';
      const itemId = trigger.getAttribute('data-id') || '';

      // Reset Form State
      form.reset();
      formView.style.display = 'block';
      successView.style.display = 'none';
      submitError.style.display = 'none';
      submitBtn.disabled = false;
      submitBtn.innerText = 'Submit Enquiry & Request Call';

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
      const itemBanner = document.getElementById('modal-item-banner');
      const mobileFields = document.getElementById('mobile-specific-fields');
      const utilityFields = document.getElementById('utility-specific-fields');
      const voucherFields = document.getElementById('voucher-specific-fields');

      modal.setAttribute('data-enquiry-type', type);
      if (itemBanner) itemBanner.style.display = 'flex';
      if (mobileFields) mobileFields.style.display = 'none';
      if (utilityFields) utilityFields.style.display = 'none';
      if (voucherFields) voucherFields.style.display = 'none';

      if (type === 'mobile') {
        modalEyebrow.innerText = 'B2B Handset Enquiry';
        modalTitle.innerText = 'Enquire for ' + title;
        bannerSubtitle.innerText = 'Brand: ' + (brand || 'Handset') + ' · Direct Dealer Pricing · Maur Mandi';
        if (mobileFields) mobileFields.style.display = 'block';

        // Populate Variants WITHOUT Prices
        const variantSelect = document.getElementById('modal-variant-select');
        if (variantSelect) {
          variantSelect.innerHTML = '';
          let variants = [];
          try {
            variants = JSON.parse(trigger.getAttribute('data-variants') || '[]');
          } catch (err) {}
          if (variants.length > 0) {
            variants.forEach(function (v) {
              const opt = document.createElement('option');
              const label = v.storage + (v.ram ? ' · ' + v.ram : '');
              opt.value = label;
              opt.innerText = label;
              variantSelect.appendChild(opt);
            });
          } else {
            variantSelect.innerHTML = '<option value="Standard">Standard Model</option>';
          }
        }
      } else if (type === 'utility') {
        modalEyebrow.innerText = 'Utility Bill Settlement';
        modalTitle.innerText = title;
        bannerSubtitle.innerText = 'Provider: ' + (brand || 'National Biller') + ' · Instant Receipt';
        if (utilityFields) utilityFields.style.display = 'block';
      } else if (type === 'voucher') {
        modalEyebrow.innerText = 'Brand Gift Card';
        modalTitle.innerText = 'Order ' + title;
        if (itemBanner) itemBanner.style.display = 'none';
        if (voucherFields) voucherFields.style.display = 'block';

        // Populate Denominations
        const denomSelect = document.getElementById('modal-denomination-select');
        if (denomSelect) {
          denomSelect.innerHTML = '';
          let denoms = [];
          try {
            denoms = JSON.parse(trigger.getAttribute('data-denominations') || '[]');
          } catch (err) {}
          if (denoms.length > 0) {
            denoms.forEach(function (d) {
              const opt = document.createElement('option');
              opt.value = d;
              opt.innerText = '₹' + Number(d).toLocaleString('en-IN');
              denomSelect.appendChild(opt);
            });
          } else {
            denomSelect.innerHTML = '<option value="1000">₹1,000</option>';
          }

          const selectedAmt = trigger.getAttribute('data-selected-amount');
          if (selectedAmt) {
            denomSelect.value = selectedAmt;
          }
        }
      } else {
        modalEyebrow.innerText = 'Customer Desk';
        modalTitle.innerText = 'General Store Enquiry';
        bannerSubtitle.innerText = 'श्री Bala Ji Mobile Showroom · Maur Mandi';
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
      if (nameError) nameError.style.display = 'none';
      if (phoneError) phoneError.style.display = 'none';
      if (consentError) consentError.style.display = 'none';
      if (submitError) submitError.style.display = 'none';

      let isValid = true;

      if (!nameInput.value || nameInput.value.trim().length < 2) {
        if (nameError) nameError.style.display = 'block';
        nameInput.focus();
        isValid = false;
      }

      const phoneClean = (phoneInput.value || '').replace(/\D/g, '');
      if (phoneClean.length !== 10) {
        if (phoneError) phoneError.style.display = 'block';
        if (isValid) phoneInput.focus();
        isValid = false;
      }

      if (consentInput && !consentInput.checked) {
        if (consentError) consentError.style.display = 'block';
        isValid = false;
      }

      if (!isValid) return;

      // Submit Payload
      submitBtn.disabled = true;
      submitBtn.innerText = 'Submitting Request...';

      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());
      payload.customerPhone = phoneClean;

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
          if (successRef) successRef.innerText = data.reference || 'BM-REQ-SUCCESS';
        } else {
          throw new Error(data.message || 'Server returned an error.');
        }
      } catch (err) {
        submitBtn.disabled = false;
        submitBtn.innerText = 'Submit Enquiry & Request Call';
        if (submitError) submitError.style.display = 'flex';
        if (submitErrorMsg) submitErrorMsg.innerText = 'Unable to send enquiry right now. Please call us directly at 94170-24178.';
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
    const sortSelect = document.getElementById('sort-filter');
    const searchInput = document.getElementById('catalog-search');
    const cards = Array.from(catalogGrid.querySelectorAll('.b2b-phone-card, .phone-card'));
    const emptyState = document.getElementById('catalog-empty-state');
    const countBadge = document.getElementById('catalog-count-badge');

    let activeBrand = 'all';

    function filterAndSortCards() {
      const searchTerm = (searchInput ? searchInput.value : '').toLowerCase().trim();
      const sortValue = sortSelect ? sortSelect.value : 'popular';

      let visibleCount = 0;

      cards.forEach(function (card) {
        const brand = (card.getAttribute('data-brand') || '').toLowerCase().trim();
        const model = (card.getAttribute('data-model') || '').toLowerCase().trim();
        const text = (brand + ' ' + model).toLowerCase();

        // Exact Brand Match (or all)
        const targetBrand = activeBrand.toLowerCase().trim();
        const matchesBrand = targetBrand === 'all' || brand === targetBrand;

        // Search Match
        const matchesSearch = !searchTerm || text.includes(searchTerm);

        const isVisible = matchesBrand && matchesSearch;
        if (isVisible) {
          card.classList.remove('is-hidden');
          card.style.display = 'flex';
          visibleCount++;
        } else {
          card.classList.add('is-hidden');
          card.style.display = 'none';
        }
      });

      // Sorting
      const visibleCards = cards.filter(c => !c.classList.contains('is-hidden'));
      if (sortValue === 'model-asc') {
        visibleCards.sort((a, b) => (a.getAttribute('data-model') || '').localeCompare(b.getAttribute('data-model') || ''));
      } else if (sortValue === 'brand-asc') {
        visibleCards.sort((a, b) => (a.getAttribute('data-brand') || '').localeCompare(b.getAttribute('data-brand') || ''));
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
        brandButtons.forEach(b => {
          b.classList.remove('is-active', 'btn--primary');
          b.classList.add('btn--secondary');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('is-active', 'btn--primary');
        btn.classList.remove('btn--secondary');
        btn.setAttribute('aria-selected', 'true');
        activeBrand = btn.getAttribute('data-brand-filter');
        filterAndSortCards();
      });
    });

    if (sortSelect) sortSelect.addEventListener('change', filterAndSortCards);
    if (searchInput) searchInput.addEventListener('input', filterAndSortCards);

    const resetBtn = document.getElementById('catalog-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (searchInput) searchInput.value = '';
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
