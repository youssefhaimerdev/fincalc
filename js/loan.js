/* loan.js — Loan & Mortgage Calculator */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var loanInput    = document.getElementById('loan-amount');
    var rateInput    = document.getElementById('loan-rate');
    var rateDisplay  = document.getElementById('loan-rate-display');
    var termInput    = document.getElementById('loan-term');
    var termUnit     = document.getElementById('term-unit');
    var resPayment   = document.getElementById('res-payment');
    var resTotalPaid = document.getElementById('res-total-paid');
    var resTotalInt  = document.getElementById('res-total-interest');
    var resPrincipal = document.getElementById('res-principal');
    var tableBody    = document.getElementById('amort-body');
    var showAllBtn   = document.getElementById('show-all-btn');
    var chartCanvas  = document.getElementById('loan-chart');

    if (!loanInput) return;

    var chart = null;
    var fullSchedule = [];
    var showAll = false;

    if (rateInput && rateDisplay) {
      rateInput.addEventListener('input', function () {
        rateDisplay.textContent = parseFloat(rateInput.value).toFixed(2) + '%';
        calculate();
      });
    }

    function calculate() {
      var principal  = parseFloat(loanInput.value)  || 0;
      var annualRate = parseFloat(rateInput.value)   || 0;
      var termVal    = parseFloat(termInput.value)   || 0;
      var isYears    = termUnit ? termUnit.value === 'years' : true;
      var months     = isYears ? termVal * 12 : termVal;
      var monthRate  = annualRate / 100 / 12;

      if (principal <= 0 || months <= 0) return;

      var payment;
      if (monthRate === 0) {
        payment = principal / months;
      } else {
        payment = principal * (monthRate * Math.pow(1 + monthRate, months)) /
                  (Math.pow(1 + monthRate, months) - 1);
      }

      var totalPaid     = payment * months;
      var totalInterest = totalPaid - principal;

      if (resPayment)   resPayment.textContent   = formatMoneyFull(payment);
      if (resTotalPaid) resTotalPaid.textContent = formatMoney(totalPaid);
      if (resTotalInt)  resTotalInt.textContent  = formatMoney(totalInterest);
      if (resPrincipal) resPrincipal.textContent = formatMoney(principal);

      // Build amortization schedule
      fullSchedule = [];
      var balance = principal;
      for (var i = 1; i <= months; i++) {
        var intPayment  = balance * monthRate;
        var princPayment = payment - intPayment;
        balance -= princPayment;
        fullSchedule.push({
          month: i,
          payment: payment,
          principal: princPayment,
          interest: intPayment,
          balance: Math.max(0, balance),
        });
      }

      renderTable();
      drawChart(months, payment, monthRate, principal);

      window.gaEvent('calculator_used', { calculator: 'loan', amount: principal, rate: annualRate, months: months });
      window.gaEvent('result_viewed',   { calculator: 'loan', monthly_payment: payment.toFixed(2) });
    }

    function renderTable() {
      if (!tableBody) return;
      var rows = showAll ? fullSchedule : fullSchedule.slice(0, 24);
      tableBody.innerHTML = rows.map(function (r) {
        return '<tr>' +
          '<td>Month ' + r.month + '</td>' +
          '<td>' + formatMoneyFull(r.payment) + '</td>' +
          '<td>' + formatMoneyFull(r.principal) + '</td>' +
          '<td>' + formatMoneyFull(r.interest) + '</td>' +
          '<td>' + formatMoneyFull(r.balance) + '</td>' +
          '</tr>';
      }).join('');
      if (showAllBtn) {
        showAllBtn.style.display = fullSchedule.length > 24 ? 'inline-flex' : 'none';
        showAllBtn.textContent = showAll ? 'Show Less' : 'Show All ' + fullSchedule.length + ' Months';
      }
    }

    function drawChart(months, payment, monthRate, principal) {
      if (!chartCanvas || typeof Chart === 'undefined') return;
      if (chart) chart.destroy();

      var principalData = [], interestData = [], labels = [];
      var balance = principal;
      var cumPrinc = 0, cumInt = 0;

      for (var i = 1; i <= months; i++) {
        var intPay   = balance * monthRate;
        var princPay = payment - intPay;
        balance -= princPay;
        cumPrinc += princPay;
        cumInt   += intPay;
        if (i % 12 === 0 || i === 1 || i === months) {
          labels.push('Mo ' + i);
          principalData.push(+cumPrinc.toFixed(2));
          interestData.push(+cumInt.toFixed(2));
        }
      }

      chart = new Chart(chartCanvas, {
        type: 'bar',
        data: {
          labels: labels,
          datasets: [
            { label: 'Principal Paid', data: principalData, backgroundColor: '#10B981', borderRadius: 4 },
            { label: 'Interest Paid',  data: interestData,  backgroundColor: '#FCA5A5', borderRadius: 4 },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: '#94A3B8', font: { family: 'DM Sans', size: 12 } } },
            tooltip: {
              callbacks: { label: function (c) { return c.dataset.label + ': $' + c.raw.toLocaleString(); } },
            },
          },
          scales: {
            x: { stacked: true, ticks: { color: '#94A3B8', font: { size: 11 } }, grid: { display: false } },
            y: {
              stacked: true,
              ticks: { color: '#94A3B8', font: { size: 11 },
                callback: function (v) { return '$' + (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v); } },
              grid: { color: 'rgba(0,0,0,.04)' },
            },
          },
        },
      });
    }

    if (showAllBtn) {
      showAllBtn.addEventListener('click', function () {
        showAll = !showAll;
        renderTable();
        window.gaEvent('cta_clicked', { action: 'show_full_amortization' });
      });
    }

    [loanInput, rateInput, termInput].forEach(function (el) { el.addEventListener('input', calculate); });
    if (termUnit) termUnit.addEventListener('change', calculate);

    calculate();
  });
})();
