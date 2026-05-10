/* budget.js — Monthly Budget Calculator */
(function () {
  'use strict';

  var expenseRows = [
    { label: 'Rent / Mortgage', amount: 1200 },
    { label: 'Groceries', amount: 400 },
    { label: 'Utilities', amount: 150 },
    { label: 'Transportation', amount: 200 },
    { label: 'Insurance', amount: 180 },
  ];

  var incomeInput    = document.getElementById('monthly-income');
  var expenseList    = document.getElementById('expense-list');
  var addRowBtn      = document.getElementById('add-expense-row');
  var resIncome      = document.getElementById('res-income');
  var resExpenses    = document.getElementById('res-expenses');
  var resSavings     = document.getElementById('res-savings');
  var resSavingsPct  = document.getElementById('res-savings-pct');
  var savingsBarFill = document.getElementById('savings-bar-fill');
  var resMsgEl       = document.getElementById('res-message');

  function buildRows() {
    expenseList.innerHTML = '';
    expenseRows.forEach(function (row, idx) {
      var div = document.createElement('div');
      div.className = 'expense-row';
      div.innerHTML =
        '<input type="text" value="' + row.label + '" placeholder="Expense name" aria-label="Expense name" data-idx="' + idx + '" class="exp-label">' +
        '<div class="input-wrap has-prefix"><span class="input-prefix">$</span><input type="number" value="' + row.amount + '" min="0" step="1" placeholder="0" aria-label="Expense amount" data-idx="' + idx + '" class="exp-amount"></div>' +
        '<button class="btn-remove" data-idx="' + idx + '" aria-label="Remove expense">×</button>';
      expenseList.appendChild(div);
    });
    attachRowListeners();
  }

  function attachRowListeners() {
    document.querySelectorAll('.exp-label').forEach(function (el) {
      el.addEventListener('input', function () {
        expenseRows[+el.dataset.idx].label = el.value;
      });
    });
    document.querySelectorAll('.exp-amount').forEach(function (el) {
      el.addEventListener('input', function () {
        expenseRows[+el.dataset.idx].amount = parseFloat(el.value) || 0;
        calculate();
      });
    });
    document.querySelectorAll('.btn-remove').forEach(function (el) {
      el.addEventListener('click', function () {
        expenseRows.splice(+el.dataset.idx, 1);
        buildRows();
        calculate();
      });
    });
  }

  function calculate() {
    var income = parseFloat(incomeInput.value) || 0;
    var totalExpenses = expenseRows.reduce(function (s, r) { return s + (r.amount || 0); }, 0);
    var savings = income - totalExpenses;
    var savingsPct = income > 0 ? (savings / income) * 100 : 0;

    if (resIncome)     resIncome.textContent     = formatMoney(income);
    if (resExpenses)   resExpenses.textContent   = formatMoney(totalExpenses);
    if (resSavings)    resSavings.textContent    = (savings < 0 ? '-' : '') + formatMoney(Math.abs(savings));
    if (resSavingsPct) resSavingsPct.textContent = formatPct(Math.max(0, savingsPct));

    if (resSavings) {
      resSavings.className = 'result-value' + (savings < 0 ? ' danger' : ' highlight');
    }

    if (savingsBarFill) {
      var pct = Math.max(0, Math.min(100, savingsPct));
      savingsBarFill.style.width = pct + '%';
      savingsBarFill.style.background = pct >= 20 ? '#10B981' : pct >= 10 ? '#F59E0B' : '#EF4444';
    }

    if (resMsgEl) {
      var msg = '';
      if (savings < 0) msg = '⚠️ You\'re spending more than you earn. Review your expenses.';
      else if (savingsPct < 10) msg = '💡 Aim for a 20% savings rate. Try trimming discretionary spending.';
      else if (savingsPct < 20) msg = '✅ Good start! Financial experts recommend saving at least 20%.';
      else msg = '🎉 Excellent! You\'re saving ' + formatPct(savingsPct) + ' — above the recommended 20%.';
      resMsgEl.textContent = msg;
    }

    window.gaEvent('calculator_used', { calculator: 'budget', income: income, expenses: totalExpenses });
    window.gaEvent('result_viewed', { calculator: 'budget', savings_rate: savingsPct.toFixed(1) });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!incomeInput) return;
    buildRows();
    calculate();

    incomeInput.addEventListener('input', calculate);

    addRowBtn.addEventListener('click', function () {
      expenseRows.push({ label: 'New Expense', amount: 0 });
      buildRows();
      calculate();
      window.gaEvent('cta_clicked', { action: 'add_expense_row' });
    });
  });

})();
