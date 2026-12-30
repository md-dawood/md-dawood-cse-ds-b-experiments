let appState = {
  user: null,
  categories: [],
  currentSection: 'overview'
};

async function initDashboard() {
  try {
    const me = await Api.getMe();
    appState.user = me.user;
    Api.setUser(me.user);

    document.getElementById('userGreeting').textContent = `Hello, ${me.user.name.split(' ')[0]} 👋`;

    // Load categories first
    const catData = await Api.getCategories();
    appState.categories = catData.categories;

    // Populate category filters
    populateCategoryFilters();

    // Bind navigation
    bindNavigation();

    // Bind modals
    bindTransactionModal();
    bindCategoryModal();

    // Load overview (default)
    await loadOverview();

    // Load other sections lazily
    setupSectionLoaders();

  } catch (err) {
    console.error('Init error:', err);
    Utils.showToast('Failed to initialize: ' + err.message, 'error');
  }
}

function populateCategoryFilters() {
  const filterSelect = document.getElementById('txCategoryFilter');
  filterSelect.innerHTML = '<option value="">All Categories</option>';
  appState.categories.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat.name;
    opt.textContent = `${cat.icon} ${cat.name}`;
    filterSelect.appendChild(opt);
  });

  // Budget category dropdown
  const budgetSelect = document.getElementById('budgetCategory');
  budgetSelect.innerHTML = '';
  appState.categories
    .filter(c => c.type === 'expense' || c.type === 'both')
    .forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat.name;
      opt.textContent = `${cat.icon} ${cat.name}`;
      budgetSelect.appendChild(opt);
    });
}

function bindNavigation() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', async () => {
      const section = item.dataset.section;
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      switchSection(section);
    });
  });

  document.querySelectorAll('[data-goto]').forEach(el => {
    el.addEventListener('click', () => {
      const section = el.dataset.goto;
      document.querySelector(`.nav-item[data-section="${section}"]`)?.click();
    });
  });
}

const SECTION_TITLES = {
  overview: { title: 'Overview', subtitle: 'Your financial snapshot' },
  transactions: { title: 'Transactions', subtitle: 'All your income & expenses' },
  budgets: { title: 'Budgets', subtitle: 'Set monthly spending limits' },
  categories: { title: 'Categories', subtitle: 'Manage your categories' },
  analytics: { title: 'Analytics', subtitle: 'Insights & trends' },
  profile: { title: 'Profile', subtitle: 'Account settings' }
};

function switchSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.getElementById(`section-${name}`).classList.add('active');
  const meta = SECTION_TITLES[name];
  document.getElementById('sectionTitle').textContent = meta.title;
  document.getElementById('sectionSubtitle').textContent = meta.subtitle;
  appState.currentSection = name;

  // Load section data
  if (name === 'overview') loadOverview();
  else if (name === 'transactions') loadTransactions();
  else if (name === 'budgets') loadBudgets();
  else if (name === 'categories') loadCategories();
  else if (name === 'analytics') loadAnalytics();
  else if (name === 'profile') loadProfile();
}

function setupSectionLoaders() {
  // Handled by switchSection
}

async function loadOverview() {
  try {
    const summary = await Api.getSummary();
    const cur = appState.user?.currency || 'INR';

    const monthStats = [
      {
        label: '💵 Monthly Income',
        value: Utils.formatCurrency(summary.summary.month.income, cur),
        cls: 'income'
      },
      {
        label: '💸 Monthly Expense',
        value: Utils.formatCurrency(summary.summary.month.expense, cur),
        cls: 'expense'
      },
      {
        label: '🏦 Monthly Savings',
        value: Utils.formatCurrency(summary.summary.month.savings, cur),
        cls: 'savings'
      },
      {
        label: '📊 Savings Rate',
        value: `${summary.summary.month.savingsRate}%`,
        cls: 'savings'
      }
    ];

    document.getElementById('statsGrid').innerHTML = monthStats.map(s => `
      <div class="stat-card ${s.cls}">
        <div class="stat-label">${s.label}</div>
        <div class="stat-value">${s.value}</div>
      </div>
    `).join('');

    // Charts
    await Charts.renderTrendChart();
    await Charts.renderCategoryChart();

    // Recent transactions
    const txData = await Api.getTransactions({ limit: 5, sortBy: 'date', order: 'desc' });
    const tbody = document.getElementById('recentTransactionsBody');
    if (txData.transactions.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center muted" style="padding:40px">No transactions yet</td></tr>';
    } else {
      tbody.innerHTML = txData.transactions.map(t => `
        <tr>
          <td>${Utils.formatDate(t.date)}</td>
          <td><strong>${Utils.escapeHtml(t.category)}</strong></td>
          <td class="muted">${Utils.escapeHtml(t.description || '-')}</td>
          <td><span class="type-badge ${t.type}">${t.type}</span></td>
          <td class="text-right amount ${t.type}">${Utils.formatCurrency(t.amount, cur)}</td>
        </tr>
      `).join('');
    }
  } catch (err) {
    console.error('Overview error:', err);
    Utils.showToast('Failed to load overview', 'error');
  }
}

async function loadCategories() {
  try {
    const data = await Api.getCategories();
    appState.categories = data.categories;

    const container = document.getElementById('categoriesList');
    if (data.categories.length === 0) {
      container.innerHTML = '<p class="muted text-center" style="padding:40px">No categories yet</p>';
      return;
    }

    container.innerHTML = data.categories.map(cat => `
      <div class="category-card">
        <div class="category-icon" style="background: ${cat.color}20; color: ${cat.color}">
          ${cat.icon}
        </div>
        <div class="category-info">
          <div class="category-name">${Utils.escapeHtml(cat.name)}</div>
          <div class="category-type">${cat.type}</div>
        </div>
        <div class="category-actions">
          <button class="action-btn" onclick="editCategory('${cat._id}')">✏️</button>
          ${!cat.isDefault ? `<button class="action-btn delete" onclick="deleteCategory('${cat._id}')">🗑️</button>` : ''}
        </div>
      </div>
    `).join('');
  } catch (err) {
    Utils.showToast('Failed to load categories', 'error');
  }
}

async function loadAnalytics() {
  try {
    await Charts.renderDailyChart();
    await Charts.renderPaymentChart();

    const topData = await Api.getTopCategories(5);
    const container = document.getElementById('topCategoriesList');
    const cur = appState.user?.currency || 'INR';

    if (topData.categories.length === 0) {
      container.innerHTML = '<p class="muted text-center" style="padding:20px">No spending data this month</p>';
      return;
    }

    container.innerHTML = topData.categories.map((c, i) => `
      <div class="top-item">
        <div class="top-rank">${i + 1}</div>
        <div class="top-name">${Utils.escapeHtml(c._id)}</div>
        <div class="top-amount">${Utils.formatCurrency(c.total, cur)}</div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Analytics error:', err);
    Utils.showToast('Failed to load analytics', 'error');
  }
}

async function loadProfile() {
  try {
    const data = await Api.getMe();
    const u = data.user;
    document.getElementById('profileName').value = u.name || '';
    document.getElementById('profileCurrency').value = u.currency || 'INR';
    document.getElementById('profileIncomeGoal').value = u.monthlyIncomeGoal || 0;
    document.getElementById('profileSavingsGoal').value = u.monthlySavingsGoal || 0;

    // Bind forms
    document.getElementById('profileForm').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await Api.updateProfile({
          name: document.getElementById('profileName').value,
          currency: document.getElementById('profileCurrency').value,
          monthlyIncomeGoal: Number(document.getElementById('profileIncomeGoal').value),
          monthlySavingsGoal: Number(document.getElementById('profileSavingsGoal').value)
        });
        appState.user = res.user;
        Api.setUser(res.user);
        Utils.showToast('Profile updated!', 'success');
      } catch (err) {
        Utils.showToast(err.message, 'error');
      }
    };

    document.getElementById('passwordForm').onsubmit = async (e) => {
      e.preventDefault();
      try {
        await Api.changePassword(
          document.getElementById('currentPassword').value,
          document.getElementById('newPassword').value
        );
        document.getElementById('currentPassword').value = '';
        document.getElementById('newPassword').value = '';
        Utils.showToast('Password changed!', 'success');
      } catch (err) {
        Utils.showToast(err.message, 'error');
      }
    };
  } catch (err) {
    Utils.showToast('Failed to load profile', 'error');
  }
}

// Transaction Modal
function bindTransactionModal() {
  const modal = document.getElementById('transactionModal');
  const form = document.getElementById('transactionForm');

  document.getElementById('addTransactionTopBtn').addEventListener('click', () => openTransactionModal());
  document.getElementById('closeTransactionModal').addEventListener('click', () => modal.classList.add('hidden'));
  document.getElementById('cancelTransactionModal').addEventListener('click', () => modal.classList.add('hidden'));

  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  // Type change → filter categories
  document.getElementById('txType').addEventListener('change', updateTxCategoryOptions);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('txId').value;
    const payload = {
      type: document.getElementById('txType').value,
      amount: Number(document.getElementById('txAmount').value),
      category: document.getElementById('txCategory').value,
      date: document.getElementById('txDate').value,
      paymentMethod: document.getElementById('txPaymentMethod').value,
      description: document.getElementById('txDescription').value
    };

    try {
      if (id) {
        await Api.updateTransaction(id, payload);
        Utils.showToast('Transaction updated!', 'success');
      } else {
        await Api.createTransaction(payload);
        Utils.showToast('Transaction added!', 'success');
      }
      modal.classList.add('hidden');
      await refreshAfterTransactionChange();
    } catch (err) {
      Utils.showToast(err.message, 'error');
    }
  });
}

function updateTxCategoryOptions() {
  const type = document.getElementById('txType').value;
  const select = document.getElementById('txCategory');
  const filtered = appState.categories.filter(c =>
    c.type === type || c.type === 'both'
  );
  select.innerHTML = filtered.map(c =>
    `<option value="${Utils.escapeHtml(c.name)}">${c.icon} ${Utils.escapeHtml(c.name)}</option>`
  ).join('');
}

function openTransactionModal(transaction = null) {
  const modal = document.getElementById('transactionModal');
  const form = document.getElementById('transactionForm');
  form.reset();

  if (transaction) {
    document.getElementById('transactionModalTitle').textContent = 'Edit Transaction';
    document.getElementById('txId').value = transaction._id;
    document.getElementById('txType').value = transaction.type;
    updateTxCategoryOptions();
    document.getElementById('txAmount').value = transaction.amount;
    document.getElementById('txCategory').value = transaction.category;
    document.getElementById('txDate').value = Utils.formatDateInput(transaction.date);
    document.getElementById('txPaymentMethod').value = transaction.paymentMethod || 'cash';
    document.getElementById('txDescription').value = transaction.description || '';
  } else {
    document.getElementById('transactionModalTitle').textContent = 'Add Transaction';
    document.getElementById('txId').value = '';
    document.getElementById('txType').value = 'expense';
    updateTxCategoryOptions();
    document.getElementById('txDate').value = Utils.formatDateInput(new Date());
    document.getElementById('txPaymentMethod').value = 'cash';
  }

  modal.classList.remove('hidden');
}

async function refreshAfterTransactionChange() {
  // Refresh categories (may have changed)
  const catData = await Api.getCategories();
  appState.categories = catData.categories;
  populateCategoryFilters();

  if (appState.currentSection === 'overview') await loadOverview();
  else if (appState.currentSection === 'transactions') await loadTransactions();
  else if (appState.currentSection === 'budgets') await loadBudgets();
  else if (appState.currentSection === 'analytics') await loadAnalytics();
}

// Category Modal
function bindCategoryModal() {
  const modal = document.getElementById('categoryModal');
  document.getElementById('addCategoryBtn').addEventListener('click', () => {
    document.getElementById('categoryForm').reset();
    document.getElementById('catId').value = '';
    document.getElementById('categoryModalTitle').textContent = 'New Category';
    modal.classList.remove('hidden');
  });

  document.getElementById('closeCategoryModal').addEventListener('click', () => modal.classList.add('hidden'));
  document.getElementById('cancelCategoryModal').addEventListener('click', () => modal.classList.add('hidden'));

  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  document.getElementById('categoryForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('catId').value;
    const payload = {
      name: document.getElementById('catName').value.trim(),
      type: document.getElementById('catType').value,
      icon: document.getElementById('catIcon').value.trim() || '📦',
      color: document.getElementById('catColor').value
    };

    try {
      if (id) {
        await Api.updateCategory(id, payload);
        Utils.showToast('Category updated!', 'success');
      } else {
        await Api.createCategory(payload);
        Utils.showToast('Category created!', 'success');
      }
      modal.classList.add('hidden');
      await loadCategories();
      // Refresh categories in state
      const catData = await Api.getCategories();
      appState.categories = catData.categories;
      populateCategoryFilters();
    } catch (err) {
      Utils.showToast(err.message, 'error');
    }
  });
}

async function editCategory(id) {
  const cat = appState.categories.find(c => c._id === id);
  if (!cat) return;
  document.getElementById('catId').value = cat._id;
  document.getElementById('catName').value = cat.name;
  document.getElementById('catType').value = cat.type;
  document.getElementById('catIcon').value = cat.icon;
  document.getElementById('catColor').value = cat.color;
  document.getElementById('categoryModalTitle').textContent = 'Edit Category';
  document.getElementById('categoryModal').classList.remove('hidden');
}

async function deleteCategory(id) {
  if (!confirm('Delete this category?')) return;
  try {
    await Api.deleteCategory(id);
    Utils.showToast('Category deleted', 'success');
    await loadCategories();
    const catData = await Api.getCategories();
    appState.categories = catData.categories;
    populateCategoryFilters();
  } catch (err) {
    Utils.showToast(err.message, 'error');
  }
}