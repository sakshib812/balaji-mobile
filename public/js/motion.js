/**
 * Balaji Mobile - Lightweight Motion & UI Controller
 * Zero third-party dependencies.
 */

(function () {
  'use strict';

  // 1. Intersection Observer for Scroll Reveals
  function initScrollReveals() {
    // If reduced motion is preferred, reveal everything immediately
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const revealElements = document.querySelectorAll('.reveal');

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealElements.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    const observer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target); // One-time trigger
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px'
      }
    );

    revealElements.forEach(function (el) {
      observer.observe(el);
    });
  }

  // 2. Sticky Header with Scroll Throttling
  function initStickyHeader() {
    const header = document.querySelector('.site-header');
    if (!header) return;

    let ticking = false;

    window.addEventListener(
      'scroll',
      function () {
        if (!ticking) {
          window.requestAnimationFrame(function () {
            if (window.scrollY > 20) {
              header.classList.add('is-scrolled');
            } else {
              header.classList.remove('is-scrolled');
            }
            ticking = false;
          });
          ticking = true;
        }
      },
      { passive: true }
    );
  }

  // 3. Mobile Navigation Menu Toggle with Focus Trap & Escape key
  function initMobileNav() {
    const toggleBtn = document.querySelector('[data-mobile-menu-toggle]');
    const mobileNav = document.getElementById('mobile-nav');
    if (!toggleBtn || !mobileNav) return;

    function openMenu() {
      toggleBtn.setAttribute('aria-expanded', 'true');
      mobileNav.removeAttribute('hidden');
      document.body.style.overflow = 'hidden';
      const firstLink = mobileNav.querySelector('a, button');
      if (firstLink) firstLink.focus();
    }

    function closeMenu() {
      toggleBtn.setAttribute('aria-expanded', 'false');
      mobileNav.setAttribute('hidden', '');
      document.body.style.overflow = '';
      toggleBtn.focus();
    }

    toggleBtn.addEventListener('click', function () {
      const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
      if (isExpanded) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    // Close on Escape key
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
        closeMenu();
      }
    });

    // Close on backdrop / click outside
    mobileNav.addEventListener('click', function (e) {
      if (e.target === mobileNav) {
        closeMenu();
      }
    });
  }

  // 4. Modal Dialog Controller
  function initModals() {
    const modalTriggers = document.querySelectorAll('[data-modal-open]');
    modalTriggers.forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        const modalId = trigger.getAttribute('data-modal-open');
        const modal = document.getElementById(modalId);
        if (modal && typeof modal.showModal === 'function') {
          modal.showModal();
          modal._triggerElement = trigger;
        }
      });
    });

    const closeButtons = document.querySelectorAll('[data-modal-close]');
    closeButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const modal = btn.closest('dialog');
        if (modal) {
          modal.close();
          if (modal._triggerElement) {
            modal._triggerElement.focus();
          }
        }
      });
    });

    // Close on backdrop click
    const dialogs = document.querySelectorAll('dialog.modal-dialog');
    dialogs.forEach(function (dialog) {
      dialog.addEventListener('click', function (e) {
        const rect = dialog.getBoundingClientRect();
        const isInDialog =
          rect.top <= e.clientY &&
          e.clientY <= rect.top + rect.height &&
          rect.left <= e.clientX &&
          e.clientX <= rect.left + rect.width;
        if (!isInDialog) {
          dialog.close();
          if (dialog._triggerElement) {
            dialog._triggerElement.focus();
          }
        }
      });

      dialog.addEventListener('close', function () {
        if (dialog._triggerElement) {
          dialog._triggerElement.focus();
        }
      });
    });
  }

  // Initialize all controllers when DOM is ready
  document.addEventListener('DOMContentLoaded', function () {
    initScrollReveals();
    initStickyHeader();
    initMobileNav();
    initModals();
  });
})();
