/* compound.js — Compound Interest Calculator */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var principalInput   = document.getElementById('ci-principal');
    var rateInput        = document.getElementById('ci-rate');
    var rateDisplay      = document.getElementById('ci-rate-display');
    var yearsInput       = document.getElementById('ci-years');
    var yearsDisplay     = document.getElementById('ci-years-display');
    var compoundSel      = document.getElementById('ci-compound');
    var monthlyInput     = document.getElementById('ci-monthly');
    var resFutureVal     = document.getElementById('res-future-value');
    var resTotalContrib  = document.getElementById('res-total-contributions');
    var resTotalInterest = document.getElementById('res-total-interest');
    var resMultiplier    = document.getElementById('res-multiplier');
    var chartCanvas      = document.getElementById('compound-chart');
    var tabBtns          = document.querySelectorAll('.tab-btn');

    if (!principalInput) return;

    var chart     = null;
    var chartMode = 'growth'; // 'growth' | 'breakdown'

    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        tabBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        chartMode = btn.dataset.mode;
        calculate();
        window.gaEvent('cta_clicked', { action: 'chart_tab_' + chartMode });
      });
    });

    if (rateInput && rateDisplay) {
      rateInput.addEventListener('input', function () {
        rateDisplay.textContent = parseFloat(rateInput.value).toFixed(1) + '%';
        calculate();
      });
    }

    if (yearsInput && yearsDisplay) {
      yearsInput.addEventListener('input', function () {
        yearsDisplay.textContent = yearsInput.value + ' yr' + (yearsInput.value == 1 ? '' : 's');
        calculate();
      });
    }

    function getFrequency() {
      if (!compoundSel) return 12;
      return parseInt(compoundSel.value, 10);
    }

    function calculate() {
      var P      = parseFloat(principalInput.value)  || 0;
      var r      = parseFloat(rateInput.value) / 100 || 0;
      var t      = parseFloat(yearsInput.value)      || 0;
      var n      = getFrequency();
      var pmt    = parseFloat(monthlyInput ? monthlyInput.value : 0) || 0;
      var months = t * 12;

      // Compound interest: A = P(1 + r/n)^(nt) + PMT * [((1+r/n)^(nt)-1)/(r/n)]
      var rn = r / n;
      var nt = n * t;
      var futureValue;

      if (rn === 0) {
        futureValue = P + pmt * months;
      } else {
        var lumpSum     = P * Math.pow(1 + rn, nt);
        var annuityPart = pmt * (Math.pow(1 + r / 12, months) - 1) / (r / 12);
        futureValue     = lumpSum + annuityPart;
      }

      var totalContrib  = P + pmt * months;
      var totalInterest = futureValue - totalContrib;
      var multiplier    = P > 0 ? (futureValue / P) : 0;

      if (resFutureVal)     resFutureVal.textContent     = formatMoney(futureValue);
      if (resTotalContrib)  resTotalContrib.textContent  = formatMoney(totalContrib);
      if (resTotalInterest) resTotalInterest.textContent = formatMoney(Math.max(0, totalInterest));
      if (resMultiplier)    resMultiplier.textContent    = multiplier.toFixed(2) + '×';

      buildChart(P, r, n, t, pmt, futureValue, totalContrib);

      window.gaEvent('calculator_used', { calculator: 'compound_interest', principal: P, rate: r * 100, years: t });
      window.gaEvent('result_viewed',   { calculator: 'compound_interest', future_value: futureValue.toFixed(0) });
    }

    function buildChart(P, r, n, t, pmt, finalFV, totalContrib) {
      if (!chartCanvas || typeof Chart === 'undefined') return;
      if (chart) chart.destroy();

      if (chartMode === 'breakdown') {
        var interest = finalFV - totalContrib;
        chart = new Chart(chartCanvas, {
          type: 'doughnut',
          data: {
            labels: ['Initial Deposit', 'Monthly Contributions', 'Interest Earned'],
            datasets: [{
              data: [P, Math.max(0, totalContrib - P), Math.max(0, interest)],
              backgroundColor: ['#2563EB', '#0F1F3D', '#10B981'],
              borderWidth: 0,
              hoverOffset: 8,
            }],
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
              legend: { position: 'bottom', labels: { color: '#94A3B8', font: { family: 'DM Sans', size: 12 }, padding: 16 } },
              tooltip: {
                callbacks: { label: function (c) { return c.label + ': $' + c.raw.toLocaleString(); } },
              },
            },
          },
        });
        return;
      }

      // Growth chart
      var labels = [], withInterest = [], withoutInterest = [];
      var rn = r / n;
      for (var yr = 0; yr <= t; yr++) {
        labels.push('Year ' + yr);
        var nt = n * yr;
        var mo = yr * 12;
        var fv = rn === 0
          ? P + pmt * mo
          : P * Math.pow(1 + rn, nt) + (rn > 0 ? pmt * (Math.pow(1 + r / 12, mo) - 1) / (r / 12) : 0);
        withInterest.push(+fv.toFixed(2));
        withoutInterest.push(+(P + pmt * mo).toFixed(2));
      }

      chart = new Chart(chartCanvas, {
        type: 'line',
        data: {
          labels: labels,
          datasets: [
            {
              label: 'With Compound Interest',
              data: withInterest,
              borderColor: '#10B981',
              backgroundColor: 'rgba(16,185,129,.1)',
              fill: true, tension: 0.4, pointRadius: 3, pointBackgroundColor: '#10B981',
            },
            {
              label: 'Without Interest',
              data: withoutInterest,
              borderColor: '#94A3B8',
              backgroundColor: 'transparent',
              borderDash: [5, 4], tension: 0.4, pointRadius: 0,
            },
          ],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { labels: { color: '#94A3B8', font: { family: 'DM Sans', size: 12 } } },
            tooltip: {
              callbacks: { label: function (c) { return c.dataset.label + ': $' + c.raw.toLocaleString(); } },
            },
          },
          scales: {
            x: { ticks: { color: '#94A3B8', font: { size: 11 } }, grid: { color: 'rgba(0,0,0,.04)' } },
            y: {
              ticks: { color: '#94A3B8', font: { size: 11 },
                callback: function (v) { return '$' + (v >= 1000000 ? (v / 1000000).toFixed(1) + 'M' : v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v); } },
              grid: { color: 'rgba(0,0,0,.04)' },
            },
          },
        },
      });
    }

    [principalInput, rateInput, yearsInput, monthlyInput].forEach(function (el) {
      if (el) el.addEventListener('input', calculate);
    });
    if (compoundSel) compoundSel.addEventListener('change', calculate);

    calculate();
  });
})();
