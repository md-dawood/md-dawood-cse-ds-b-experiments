async function loadBudgets() {
  try {
    const monthEl = document.getElementById('budgetMonth');
    const yearEl = document.getElementById('budgetYear');

    if (!monthEl.value) monthEl.value = new Date().getMonth() + 1;
    if (!yearEl.value) yearEl.value = new Date().getFullYear();

    const data = await Api.getBudgets(monthEl.value, yearEl.value);
    const container = document.getElementById('budgetsList');
    const cur = appState.user?.currency || 'INR';

    if (data.budgets.length === 0) {
      container.innerHTML = '<p class="muted text-center" style="padding:40px;grid-column:1/-1">No budgets set for this month. Add one below!</p>';
      return;
    }

    container.innerHTML = data.budgets.map(b => {
      const pct = Math.min(b.percentage, 100);
      const barClass = b.status === 'exceeded' ? 'exceeded' : b.status === 'warning' ? 'warning' : '';
      return `
        <div class="budget-card">
          <div class="budget-header">
            <div class="budget-category">${Utils.escapeHtml(b.category)}</div>
            <span class="budget-status ${b.status}">${b.status}</span>
          </div>
          <div class="budget-amounts">
            <span>Spent: ${Utils.formatCurrency(b.spent, cur)}</span>
            <span>Limit: ${Utils.formatCurrency(b.amount, cur)}</span>
          </div>
          <div class="budget-progress">
            <div class="budget-progress-bar ${barClass}" style="width: ${pct}%"></div>
          </div>
          <div class="budget-spent">${b.percentage}% used</div>
          <div class="budget-remaining">
            ${b.remaining >= 0
              ? `Remaining: ${Utils.formatCurrency(b.remaining, cur)}`
              : `Over budget by ${Utils.formatCurrency(Math.abs(b.remaining), cur)}`}
          </div>
          <div style="margin-top:12px">
            <button class="btn btn-ghost" style="font-size:12px;padding:6px 10px" onclick="deleteBudget('${b._id}')">Delete</button>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.error('Load budgets error:', err);
    Utils.showToast('Failed to load budgets', 'error');
  }
}

async function deleteBudget(id) {
  if (!confirm('Delete this budget?')) return;
  try {
    await Api.deleteBudget(id);
    Utils.showToast('Budget deleted', 'success');
    await loadBudgets();
  } catch (err) {
    Utils.showToast(err.message, 'error');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('budgetForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const month = Number(document.getElementById('budgetMonth').value);
      const year = Number(document.getElementById('budgetYear').value);

      const payload = {
        category: document.getElementById('budgetCategory').value,
        amount: Number(document.getElementById('budgetAmount').value),
        alertThreshold: Number(document.getElementById('budgetThreshold').value) || 80,
        month,
        year
      };

      try {
        await Api.saveBudget(payload);
        Utils.showToast('Budget saved!', 'success');
        document.getElementById('budgetAmount').value = '';
        await loadBudgets();
      } catch (err) {
        Utils.showToast(err.message, 'error');
      }
    });
  }

  const loadBtn = document.getElementById('loadBudgetsBtn');
  if (loadBtn) loadBtn.addEventListener('click', loadBudgets);
});