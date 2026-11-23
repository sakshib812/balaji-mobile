/**
 * Balaji Mobile - Motion & UI Controller
 * Theme: Crimson Obsidian & Gold
 * Zero external libraries: vanilla JS modules only.
 */

(function () {
  'use strict';

  // 1. Scroll Progress Indicator (2px gold bar at top of viewport)
  function initScrollProgress() {
    let progressBar = document.querySelector('.scroll-progress-bar');
    if (!progressBar) {
      progressBar = document.createElement('div');
      progressBar.className = 'scroll-progress-bar';
      document.body.prepend(progressBar);
    }

    let ticking = false;
    function updateProgress() {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      progressBar.style.width = Math.min(progress, 100) + '%';
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        window.requestAnimationFrame(updateProgress);
        ticking = true;
      }
    }, { passive: true });
    updateProgress();
  }

  // 2. Sticky Glass Header Controller
  function initHeader() {
    const header = document.querySelector('.site-header');
    if (!header) return;

    let ticking = false;
    function updateHeader() {
      if (window.scrollY > 20) {
        header.classList.add('is-scrolled');
      } else {
        header.classList.remove('is-scrolled');
      }
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        window.requestAnimationFrame(updateHeader);
        ticking = true;
      }
    }, { passive: true });
    updateHeader();
  }

  // 3. Pointer-Reactive 3D Phone Tilt (Desktop fine pointer only)
  function initPhoneTilt() {
    const isPointerFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isPointerFine || prefersReducedMotion) return;

    const stage = document.querySelector('.hero-phone-stage');
    const phone = document.querySelector('.hero-phone-wrapper');
    const glow = document.querySelector('.hero-phone-glow');
    if (!stage || !phone) return;

    let targetRotX = 0;
    let targetRotY = 0;
    let targetGlowX = 0;
    let targetGlowY = 0;
    let currRotX = 0;
    let currRotY = 0;
    let currGlowX = 0;
    let currGlowY = 0;
    let rafId = null;

    function render() {
      // Smooth dampening
      currRotX += (targetRotX - currRotX) * 0.12;
      currRotY += (targetRotY - currRotY) * 0.12;
      currGlowX += (targetGlowX - currGlowX) * 0.12;
      currGlowY += (targetGlowY - currGlowY) * 0.12;

      phone.style.setProperty('--rotate-x', currRotX.toFixed(2) + 'deg');
      phone.style.setProperty('--rotate-y', currRotY.toFixed(2) + 'deg');
      if (glow) {
        phone.style.setProperty('--glow-x', currGlowX.toFixed(2) + 'px');
        phone.style.setProperty('--glow-y', currGlowY.toFixed(2) + 'px');
      }

      if (Math.abs(targetRotX - currRotX) > 0.05 || Math.abs(targetRotY - currRotY) > 0.05) {
        rafId = window.requestAnimationFrame(render);
      } else {
        rafId = null;
      }
    }

    function onMouseMove(e) {
      const rect = stage.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      // Max 8 degrees tilt
      const deltaX = (x - centerX) / centerX;
      const deltaY = (y - centerY) / centerY;
      targetRotY = Math.max(-8, Math.min(8, deltaX * 8));
      targetRotX = Math.max(-8, Math.min(8, -deltaY * 8));

      // Glow position
      targetGlowX = deltaX * 30;
      targetGlowY = deltaY * 30;

      if (!rafId) {
        rafId = window.requestAnimationFrame(render);
      }
    }

    function onMouseLeave() {
      targetRotX = 0;
      targetRotY = 0;
      targetGlowX = 0;
      targetGlowY = 0;
      if (!rafId) {
        rafId = window.requestAnimationFrame(render);
      }
    }

    stage.addEventListener('mousemove', onMouseMove, { passive: true });
    stage.addEventListener('mouseleave', onMouseLeave, { passive: true });
  }

  // 4. Spotlight Card Hover Tracker
  function initSpotlightCards() {
    const isPointerFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isPointerFine) return;

    const cards = document.querySelectorAll('.card--spotlight');
    cards.forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mouse-x', x + 'px');
        card.style.setProperty('--mouse-y', y + 'px');
      }, { passive: true });
    });
  }

  // 5. Magnetic CTA Buttons (Max 6px shift on desktop)
  function initMagneticButtons() {
    const isPointerFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isPointerFine || prefersReducedMotion) return;

    const buttons = document.querySelectorAll('.btn--magnetic');
    buttons.forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        const moveX = (x / rect.width) * 12; // max ~6px
        const moveY = (y / rect.height) * 12;
        btn.style.transform = `translate3d(${moveX.toFixed(2)}px, ${moveY.toFixed(2)}px, 0)`;
      }, { passive: true });

      btn.addEventListener('mouseleave', function () {
        btn.style.transform = 'translate3d(0, 0, 0)';
      }, { passive: true });
    });
  }

  // 6. Intersection Observer for Scroll Reveals & Off-Screen Animation Pause
  function initRevealsAndPerformance() {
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
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    revealElements.forEach(function (el) {
      observer.observe(el);
    });

    // Pause infinite marquee when off-screen to conserve CPU / GPU
    const ticker = document.querySelector('.brand-ticker');
    if (ticker && 'IntersectionObserver' in window) {
      const tickerObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          const track = entry.target.querySelector('.marquee-track');
          if (track) {
            track.style.animationPlayState = entry.isIntersecting ? 'running' : 'paused';
          }
        });
      }, { threshold: 0.05 });
      tickerObserver.observe(ticker);
    }
  }

  // 7. Full-Screen Mobile Navigation Overlay
  function initMobileMenu() {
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
      const isOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
      if (isOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
        closeMenu();
      }
    });
  }

  // Document Ready Initialization
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }

  function initAll() {
    initScrollProgress();
    initHeader();
    initPhoneTilt();
    initSpotlightCards();
    initMagneticButtons();
    initRevealsAndPerformance();
    initMobileMenu();
  }
})();
