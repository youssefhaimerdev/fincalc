/* main.js — Shared utilities for all ClearCalc pages */
(function () {
  'use strict';

  /* ── GA4 helper ─────────────────────────────────────────── */
  window.gaEvent = function (name, params) {
    if (typeof gtag === 'function') gtag('event', name, params || {});
  };

  document.addEventListener('DOMContentLoaded', function () {

    /* ── Mobile nav ───────────────────────────────────────── */
    var burger = document.getElementById('nav-burger');
    var mobile = document.getElementById('nav-mobile');
    if (burger && mobile) {
      burger.addEventListener('click', function () {
        var open = mobile.classList.toggle('open');
        burger.setAttribute('aria-expanded', open);
      });
      document.addEventListener('click', function (e) {
        if (!burger.contains(e.target) && !mobile.contains(e.target)) {
          mobile.classList.remove('open');
          burger.setAttribute('aria-expanded', 'false');
        }
      });
    }

    /* ── Active nav link ──────────────────────────────────── */
    var path = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav__links a, .nav__mobile a').forEach(function (a) {
      if (a.getAttribute('href') === path) a.classList.add('active');
    });

    /* ── FAQ accordion ────────────────────────────────────── */
    document.querySelectorAll('.faq-question').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = btn.closest('.faq-item');
        var isOpen = item.classList.contains('open');
        document.querySelectorAll('.faq-item.open').forEach(function (i) { i.classList.remove('open'); });
        if (!isOpen) item.classList.add('open');
      });
    });

    /* ── Page engaged event (30s) ─────────────────────────── */
    setTimeout(function () {
      window.gaEvent('page_engaged', { page: window.location.pathname });
    }, 30000);

    /* ── Smooth count-up for result values ────────────────── */
    window.animateValue = function (el, from, to, duration) {
      if (!el) return;
      var start = null;
      var isNeg = to < 0;
      var abs = Math.abs(to);
      function step(ts) {
        if (!start) start = ts;
        var progress = Math.min((ts - start) / duration, 1);
        var ease = 1 - Math.pow(1 - progress, 3);
        var val = from + (abs - from) * ease;
        el.textContent = (isNeg ? '-' : '') + formatMoney(val);
        el.classList.add('count-up');
        if (progress < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    };

    window.formatMoney = function (n) {
      if (isNaN(n)) return '$0';
      return '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    };

    window.formatMoneyFull = function (n) {
      if (isNaN(n)) return '$0.00';
      return '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    window.formatPct = function (n) {
      if (isNaN(n)) return '0%';
      return n.toFixed(1) + '%';
    };

  });

  /* ── Service worker ────────────────────────────────────── */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }

})();
