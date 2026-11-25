/**
 * Balaji Mobile - Gift Cards Catalog Interactive Controller
 * Pure vanilla JavaScript with zero framework dependencies.
 */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const searchInput = document.getElementById('gc-hero-search-input');
    const searchBox = document.getElementById('gc-search-box');
    const searchClearBtn = document.getElementById('gc-search-clear-btn');
    const searchDropdown = document.getElementById('gc-search-dropdown');
    const dropdownList = document.getElementById('gc-dropdown-list');
    const dropdownCount = document.getElementById('gc-dropdown-count');
    const grid = document.getElementById('giftcards-grid');
    const emptyState = document.getElementById('gc-empty-state');
    const dashedTile = document.getElementById('gc-dashed-tile');
    const dividerTitle = document.getElementById('gc-popular-divider-title');
    const filterTrack = document.getElementById('gc-filter-track');
    const filterTabs = document.querySelectorAll('.gc-filter-item');
    const exploreBtn = document.getElementById('btn-explore-brands');
    const resetSearchBtn = document.getElementById('btn-reset-gc-search');

    // Educational Modal Elements
    const infoModalBackdrop = document.getElementById('gc-info-modal-backdrop');
    const btnWhatsGiftCard = document.getElementById('btn-whats-giftcard');
    const btnCloseInfoModal = document.getElementById('btn-close-info-modal');
    const btnInfoExplore = document.getElementById('btn-info-explore');

    // Parse Cards Data
    let allCards = [];
    const dataEl = document.getElementById('gc-cards-data');
    if (dataEl) {
      try {
        allCards = JSON.parse(dataEl.textContent || '[]');
      } catch (e) {
        console.error('Failed to parse gift cards data', e);
      }
    }

    const cardTiles = Array.from(grid ? grid.querySelectorAll('.giftcard-square-tile:not(.giftcard-square-tile-dashed)') : []);

    let activeCategory = 'all';

    // -----------------------------------------------------------------------
    // Category Configuration
    // -----------------------------------------------------------------------
    const categoryTitleMap = {
      'all': 'POPULAR BRANDS',
      'hot-deals': 'HOT DEALS',
      'travel': 'TRAVEL & TRANSPORT',
      'hotels': 'HOTELS & RESORTS',
      'food': 'FOOD & DINING',
      'groceries': 'GROCERIES & ESSENTIALS',
      'shopping': 'E-COMMERCE & SHOPPING',
      'jewellery': 'JEWELLERY & LUXURY',
      'fashion': 'FASHION & LIFESTYLE',
      'electronics': 'ELECTRONICS & GADGETS',
      'entertainment': 'ENTERTAINMENT & GAMING',
      'wellness': 'BEAUTY & WELLNESS'
    };

    const hotSlugs = [
      'amazon', 'flipkart', 'swiggy', 'zomato', 'cleartrip',
      'makemytrip', 'pvr', 'reliance', 'uber', 'ikea',
      'myntra', 'nykaa', 'tanishq', 'starbucks', 'dominos', 'kfc'
    ];

    function matchesCategory(slug, name, catSlug, targetCat) {
      if (targetCat === 'all') return true;
      if (targetCat === 'hot-deals') {
        const s = (slug || '').toLowerCase();
        const n = (name || '').toLowerCase();
        return hotSlugs.some(hs => s.includes(hs) || n.includes(hs));
      }
      if (targetCat === 'hotels') {
        const s = (slug || '').toLowerCase();
        const n = (name || '').toLowerCase();
        return s.includes('hotel') || n.includes('hotel') || s.includes('stay') || s.includes('taj') || s.includes('marriott');
      }
      return catSlug === targetCat;
    }

    // -----------------------------------------------------------------------
    // Filter Grid Cards
    // -----------------------------------------------------------------------
    function updateGrid() {
      const query = (searchInput ? searchInput.value : '').toLowerCase().trim();
      let visibleCount = 0;

      cardTiles.forEach(tile => {
        const slug = tile.getAttribute('data-slug') || '';
        const name = (tile.getAttribute('data-name') || '').toLowerCase();
        const cat = tile.getAttribute('data-category') || '';

        let visible = false;
        if (query) {
          visible = name.includes(query) || slug.includes(query) || cat.includes(query);
        } else {
          visible = matchesCategory(slug, name, cat, activeCategory);
        }

        tile.style.display = visible ? 'block' : 'none';
        if (visible) visibleCount++;
      });

      // Show/Hide custom request dashed card
      if (dashedTile) {
        dashedTile.style.display = (!query && activeCategory !== 'all') ? 'block' : 'none';
      }

      // Show/Hide empty state
      if (emptyState) {
        emptyState.style.display = (visibleCount === 0) ? 'block' : 'none';
      }

      // Update section divider title
      if (dividerTitle) {
        if (query) {
          dividerTitle.innerText = `SEARCH RESULTS (${visibleCount})`;
        } else {
          dividerTitle.innerText = categoryTitleMap[activeCategory] || 'POPULAR BRANDS';
        }
      }
    }

    // -----------------------------------------------------------------------
    // Category Tabs Logic
    // -----------------------------------------------------------------------
    function setCategory(catSlug, updateUrl = true) {
      activeCategory = catSlug || 'all';

      filterTabs.forEach(tab => {
        const match = tab.getAttribute('data-cat') === activeCategory;
        tab.classList.toggle('is-active', match);
        tab.setAttribute('aria-selected', match ? 'true' : 'false');
        if (match) {
          tab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });

      if (updateUrl && window.history && window.history.replaceState) {
        const url = activeCategory === 'all' ? '/gift-cards' : `/gift-cards?category=${activeCategory}`;
        window.history.replaceState(null, '', url);
      }

      if (searchInput && searchInput.value) {
        searchInput.value = '';
        if (searchClearBtn) searchClearBtn.style.display = 'none';
        closeSearchDropdown();
      }

      updateGrid();
    }

    filterTabs.forEach(tab => {
      tab.addEventListener('click', function () {
        const cat = tab.getAttribute('data-cat') || 'all';
        setCategory(cat, true);
      });
    });

    // -----------------------------------------------------------------------
    // Live Search & Popover Dropdown
    // -----------------------------------------------------------------------
    function renderDropdown(items) {
      if (!dropdownList) return;
      dropdownList.innerHTML = '';

      if (dropdownCount) {
        const q = (searchInput ? searchInput.value : '').trim();
        dropdownCount.innerText = q ? `${items.length} brands found` : '200+ brands';
      }

      if (items.length === 0) {
        const noRes = document.createElement('div');
        noRes.className = 'gc-no-results';
        noRes.innerHTML = `
          <p>No brands found for "<strong>${escapeHtml(searchInput.value)}</strong>"</p>
          <button type="button" class="gc-pill-btn gc-pill-btn-light" id="btn-dropdown-browse-all">Browse all brands</button>
        `;
        dropdownList.appendChild(noRes);

        const btnBrowse = noRes.querySelector('#btn-dropdown-browse-all');
        if (btnBrowse) {
          btnBrowse.addEventListener('click', function () {
            searchInput.value = '';
            searchClearBtn.style.display = 'none';
            closeSearchDropdown();
            setCategory('all', true);
          });
        }
        return;
      }

      items.slice(0, 10).forEach(card => {
        const a = document.createElement('a');
        a.className = 'gc-search-result-item';
        a.href = `/gift-cards/${card.slug}`;
        a.setAttribute('role', 'option');

        const imgHtml = card.image
          ? `<img src="${card.image}" class="gc-item-logo-img" alt="${escapeHtml(card.name)}" loading="lazy" />`
          : `<span class="gc-item-fallback">${escapeHtml(card.name.charAt(0))}</span>`;

        a.innerHTML = `
          <div class="gc-item-left">
            <div class="gc-item-logo-circle">${imgHtml}</div>
            <div class="gc-item-info">
              <span class="gc-item-name">${escapeHtml(card.name)}</span>
              <span class="gc-item-sub">
                <svg class="gc-globe-icon" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10"/><line x1="21" y1="12" x2="12" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                </svg>
                Redeem online & in-store
              </span>
            </div>
          </div>
          <div class="gc-item-right">
            <svg class="gc-chevron-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </div>
        `;
        dropdownList.appendChild(a);
      });
    }

    function openSearchDropdown() {
      if (!searchDropdown) return;
      const q = (searchInput ? searchInput.value : '').toLowerCase().trim();
      const results = q
        ? allCards.filter(c => (c.name || '').toLowerCase().includes(q) || (c.slug || '').toLowerCase().includes(q))
        : allCards.slice(0, 10);

      renderDropdown(results);
      searchDropdown.style.display = 'block';
      if (searchBox) searchBox.classList.add('is-open');
    }

    function closeSearchDropdown() {
      if (searchDropdown) searchDropdown.style.display = 'none';
      if (searchBox) searchBox.classList.remove('is-open');
    }

    if (searchInput) {
      searchInput.addEventListener('focus', openSearchDropdown);
      searchInput.addEventListener('input', function () {
        const val = searchInput.value.trim();
        if (searchClearBtn) {
          searchClearBtn.style.display = val ? 'inline-flex' : 'none';
        }
        openSearchDropdown();
        updateGrid();
      });

      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          closeSearchDropdown();
        } else if (e.key === 'Enter') {
          closeSearchDropdown();
          scrollToBrands();
        }
      });
    }

    if (searchClearBtn) {
      searchClearBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (searchInput) {
          searchInput.value = '';
          searchInput.focus();
        }
        searchClearBtn.style.display = 'none';
        closeSearchDropdown();
        updateGrid();
      });
    }

    if (resetSearchBtn) {
      resetSearchBtn.addEventListener('click', function () {
        if (searchInput) searchInput.value = '';
        if (searchClearBtn) searchClearBtn.style.display = 'none';
        setCategory('all', true);
      });
    }

    // Close search dropdown on click outside
    document.addEventListener('click', function (e) {
      if (searchBox && !searchBox.contains(e.target) && searchDropdown && !searchDropdown.contains(e.target)) {
        closeSearchDropdown();
      }
    });

    // -----------------------------------------------------------------------
    // Scroll To Brands Anchor
    // -----------------------------------------------------------------------
    function scrollToBrands() {
      const anchor = document.getElementById('brands-grid-anchor');
      if (anchor) {
        const headerOffset = 80;
        const elementPosition = anchor.getBoundingClientRect().top + window.pageYOffset;
        window.scrollTo({
          top: elementPosition - headerOffset,
          behavior: 'smooth'
        });
      }
    }

    if (exploreBtn) {
      exploreBtn.addEventListener('click', scrollToBrands);
    }

    // -----------------------------------------------------------------------
    // Educational "What's a gift card?" Modal
    // -----------------------------------------------------------------------
    function openInfoModal() {
      if (infoModalBackdrop) {
        infoModalBackdrop.style.display = 'flex';
        document.body.style.overflow = 'hidden';
      }
    }

    function closeInfoModal() {
      if (infoModalBackdrop) {
        infoModalBackdrop.style.display = 'none';
        document.body.style.overflow = '';
      }
    }

    if (btnWhatsGiftCard) {
      btnWhatsGiftCard.addEventListener('click', openInfoModal);
    }
    if (btnCloseInfoModal) {
      btnCloseInfoModal.addEventListener('click', closeInfoModal);
    }
    if (btnInfoExplore) {
      btnInfoExplore.addEventListener('click', function () {
        closeInfoModal();
        scrollToBrands();
      });
    }
    if (infoModalBackdrop) {
      infoModalBackdrop.addEventListener('click', function (e) {
        if (e.target === infoModalBackdrop) {
          closeInfoModal();
        }
      });
    }

    // -----------------------------------------------------------------------
    // Initialize Category from URL on Page Load
    // -----------------------------------------------------------------------
    const urlParams = new URLSearchParams(window.location.search);
    const initialCat = urlParams.get('category') || 'all';
    setCategory(initialCat, false);

    // Escape helper
    function escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
  });
})();

