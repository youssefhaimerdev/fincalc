/* savings.js — Savings Goal Calculator */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var goalInput      = document.getElementById('savings-goal');
    var savedInput     = document.getElementById('already-saved');
    var monthlyInput   = document.getElementById('monthly-contribution');
    var rateInput      = document.getElementById('interest-rate');
    var rateDisplay    = document.getElementById('rate-display');
    var resMonths      = document.getElementById('res-months');
    var resYears       = document.getElementById('res-years');
    var resTotalSaved  = document.getElementById('res-total-saved');
    var resInterest    = document.getElementById('res-interest-earned');
    var chartCanvas    = document.getElementById('savings-chart');

    if (!goalInput) return;

    var chart = null;

    if (rateInput && rateDisplay) {
      rateInput.addEventListener('input', function () {
        rateDisplay.textContent = parseFloat(rateInput.value).toFixed(1) + '%';
        calculate();
      });
    }

    function calculate() {
      var goal       = parseFloat(goalInput.value)    || 0;
      var saved      = parseFloat(savedInput.value)   || 0;
      var monthly    = parseFloat(monthlyInput.value) || 0;
      var annualRate = parseFloat(rateInput.value)    || 0;
      var monthRate  = annualRate / 100 / 12;

      if (goal <= 0 || monthly <= 0) {
        if (resMonths) resMonths.textContent = '—';
        if (resYears)  resYears.textContent  = '—';
        return;
      }

      var remaining = goal - saved;
      var months = 0;
      var balance = saved;
      var labels = [], balances = [], contributions = [];
      var maxMonths = 600; // 50 year cap

      if (monthRate === 0) {
        months = Math.ceil(remaining / monthly);
      } else {
        while (balance < goal && months < maxMonths) {
          balance = balance * (1 + monthRate) + monthly;
          months++;
          if (months % 12 === 0 || months === 1) {
            labels.push('Yr ' + Math.round(months / 12));
            balances.push(+balance.toFixed(2));
            contributions.push(+(saved + monthly * months).toFixed(2));
          }
        }
      }

      var totalContributed = saved + monthly * months;
      var interestEarned   = balance - totalContributed;
      var years  = Math.floor(months / 12);
      var remMo  = months % 12;
      var label  = months >= maxMonths ? '50+ years' :
                   years > 0 ? years + 'y ' + (remMo > 0 ? remMo + 'm' : '') : months + ' months';

      if (resMonths)     resMonths.textContent    = months >= maxMonths ? '600+' : months;
      if (resYears)      resYears.textContent     = months >= maxMonths ? '50+' : label.trim();
      if (resTotalSaved) resTotalSaved.textContent = formatMoney(Math.min(balance, goal));
      if (resInterest)   resInterest.textContent  = formatMoney(Math.max(0, interestEarned));

      drawChart(labels, balances, contributions, goal);

      window.gaEvent('calculator_used', { calculator: 'savings_goal', goal: goal, months: months });
      window.gaEvent('result_viewed',   { calculator: 'savings_goal', years: years });
    }

    function drawChart(labels, balances, contributions, goal) {
      if (!chartCanvas || typeof Chart === 'undefined') return;
      if (chart) { chart.destroy(); }

      chart = new Chart(chartCanvas, {
        type: 'line',
        data: {
          labels: labels,
          datasets: [
            {
              label: 'Balance',
              data: balances,
              borderColor: '#10B981',
              backgroundColor: 'rgba(16,185,129,.12)',
              fill: true,
              tension: 0.4,
              pointRadius: 3,
              pointBackgroundColor: '#10B981',
            },
            {
              label: 'Contributions Only',
              data: contributions,
              borderColor: '#94A3B8',
              backgroundColor: 'transparent',
              borderDash: [5, 4],
              tension: 0.4,
              pointRadius: 0,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { labels: { color: '#94A3B8', font: { family: 'DM Sans', size: 12 } } },
            tooltip: {
              callbacks: {
                label: function (ctx) {
                  return ctx.dataset.label + ': $' + ctx.raw.toLocaleString();
                },
              },
            },
            annotation: goal ? {
              annotations: {
                goalLine: {
                  type: 'line',
                  yMin: goal, yMax: goal,
                  borderColor: 'rgba(37,99,235,.5)',
                  borderWidth: 1.5,
                  borderDash: [6, 3],
                  label: { content: 'Goal', display: true, color: '#2563EB', font: { size: 11 } },
                },
              },
            } : {},
          },
          scales: {
            x: { ticks: { color: '#94A3B8', font: { size: 11 } }, grid: { color: 'rgba(0,0,0,.04)' } },
            y: {
              ticks: {
                color: '#94A3B8', font: { size: 11 },
                callback: function (v) { return '$' + (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v); },
              },
              grid: { color: 'rgba(0,0,0,.04)' },
            },
          },
        },
      });
    }

    [goalInput, savedInput, monthlyInput].forEach(function (el) {
      el.addEventListener('input', calculate);
    });

    calculate();
  });
})();
