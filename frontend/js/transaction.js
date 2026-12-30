let txState = { page: 1, limit: 20, filters: {}, selected: new Set() };

async function loadTransactions() {
  try {
    const params = {
      page: txState.page,
      limit: txState.limit,
      ...txState.filters
    };
    const data = await Api.getTransactions(params);

    const tbody = document.getElementById('transactionsBody');
    const cur = appState.user?.currency || 'INR';

    if (data.transactions.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center muted" style="padding:40px">No transactions found</td></tr>';
    } else {
      tbody.innerHTML = data.transactions.map(t => `
        <tr>
          <td><input type="checkbox" class="tx-checkbox" data-id="${t._id}" ${txState.selected.has(t._id) ? 'checked' : ''}></td>
          <td>${Utils.formatDate(t.date)}</td>
          <td><strong>${Utils.escapeHtml(t.category)}</strong></td>
          <td class="muted">${Utils.escapeHtml(t.description || '-')}</td>
          <td class="muted">${t.paymentMethod || 'cash'}</td>
          <td><span class="type-badge ${t.type}">${t.type}</span></td>
          <td class="text-right amount ${t.type}">${Utils.formatCurrency(t.amount, cur)}</td>
          <td class="text-right">
            <button class="action-btn" onclick='openTransactionModal(${JSON.stringify(t)})'>✏️</button>
            <button class="action-btn delete" onclick="deleteTx('${t._id}')">🗑️</button>
          </td>
        </tr>
      `).join('');

      // Bind checkboxes
      document.querySelectorAll('.tx-checkbox').forEach(cb => {
        cb.addEventListener('change', () => {
          if (cb.checked) txState.selected.add(cb.dataset.id);
          else txState.selected.delete(cb.dataset.id);
        });
      });
    }

    renderPagination(data.page, data.pages, data.total);
  } catch (err) {
    console.error('Load transactions error:', err);
    Utils.showToast('Failed to load transactions', 'error');
  }
}

function renderPagination(page, pages, total) {
  const container = document.getElementById('pagination');
  if (pages <= 1) {
    container.innerHTML = `<span class="muted">Showing ${total} transaction${total !== 1 ? 's' : ''}</span>`;
    return;
  }

  let html = `<button class="page-btn" ${page === 1 ? 'disabled' : ''} onclick="txGoToPage(${page - 1})">← Prev</button>`;

  const start = Math.max(1, page - 2);
  const end = Math.min(pages, page + 2);

  if (start > 1) html += `<button class="page-btn" onclick="txGoToPage(1)">1</button>`;
  if (start > 2) html += `<span class="muted">...</span>`;

  for (let i = start; i <= end; i++) {
    html += `<button class="page-btn ${i === page ? 'active' : ''}" onclick="txGoToPage(${i})">${i}</button>`;
  }

  if (end < pages - 1) html += `<span class="muted">...</span>`;
  if (end < pages) html += `<button class="page-btn" onclick="txGoToPage(${pages})">${pages}</button>`;

  html += `<button class="page-btn" ${page === pages ? 'disabled' : ''} onclick="txGoToPage(${page + 1})">Next →</button>`;
  html += `<span class="muted" style="margin-left:12px">${total} total</span>`;

  container.innerHTML = html;
}

function txGoToPage(p) {
  txState.page = p;
  loadTransactions();
}

async function deleteTx(id) {
  if (!confirm('Delete this transaction?')) return;
  try {
    await Api.deleteTransaction(id);
    Utils.showToast('Transaction deleted', 'success');
    await loadTransactions();
  } catch (err) {
    Utils.showToast(err.message, 'error');
  }
}

// Bind filter controls
document.addEventListener('DOMContentLoaded', () => {
  const applyBtn = document.getElementById('txApplyFilters');
  if (applyBtn) {
    applyBtn.addEventListener('click', () => {
      const filters = {};
      const type = document.getElementById('txTypeFilter').value;
      const cat = document.getElementById('txCategoryFilter').value;
      const start = document.getElementById('txStartDate').value;
      const end = document.getElementById('txEndDate').value;
      const search = document.getElementById('txSearch').value.trim();

      if (type) filters.type = type;
      if (cat) filters.category = cat;
      if (start) filters.startDate = start;
      if (end) filters.endDate = end;
      if (search) filters.search = search;

      txState.filters = filters;
      txState.page = 1;
      loadTransactions();
    });
  }

  const resetBtn = document.getElementById('txResetFilters');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      document.getElementById('txTypeFilter').value = '';
      document.getElementById('txCategoryFilter').value = '';
      document.getElementById('txStartDate').value = '';
      document.getElementById('txEndDate').value = '';
      document.getElementById('txSearch').value = '';
      txState.filters = {};
      txState.page = 1;
      loadTransactions();
    });
  }

  const exportBtn = document.getElementById('exportBtn');
  if (exportBtn) {
    exportBtn.addEventListener('click', async () => {
      try {
        const token = Api.getToken();
        const res = await fetch('/api/transactions/export', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'transactions.json';
        a.click();
        URL.revokeObjectURL(url);
        Utils.showToast('Exported!', 'success');
      } catch (err) {
        Utils.showToast('Export failed', 'error');
      }
    });
  }

  const searchInput = document.getElementById('txSearch');
  if (searchInput) {
    searchInput.addEventListener('input', Utils.debounce(() => {
      const search = searchInput.value.trim();
      if (search) txState.filters.search = search;
      else delete txState.filters.search;
      txState.page = 1;
      if (appState.currentSection === 'transactions') loadTransactions();
    }, 400));
  }
});