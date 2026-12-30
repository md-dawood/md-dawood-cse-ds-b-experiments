const API_BASE = '/api';

const Api = {
  getToken() {
    return localStorage.getItem('token');
  },
  setToken(token) {
    localStorage.setItem('token', token);
  },
  clearToken() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
  getUser() {
    const u = localStorage.getItem('user');
    return u ? JSON.parse(u) : null;
  },
  setUser(user) {
    localStorage.setItem('user', JSON.stringify(user));
  },

  async request(endpoint, options = {}) {
    const token = this.getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers
      });

      const data = await res.json();

      if (res.status === 401) {
        this.clearToken();
        showAuthView();
        throw new Error('Session expired. Please login again.');
      }

      if (!res.ok) {
        throw new Error(data.message || `Request failed (${res.status})`);
      }

      return data;
    } catch (error) {
      if (error.message.includes('Failed to fetch')) {
        throw new Error('Cannot connect to server. Is backend running?');
      }
      throw error;
    }
  },

  get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  },
  post(endpoint, body) {
    return this.request(endpoint, { method: 'POST', body: JSON.stringify(body) });
  },
  put(endpoint, body) {
    return this.request(endpoint, { method: 'PUT', body: JSON.stringify(body) });
  },
  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  },

  // Auth
  login(email, password) { return this.post('/auth/login', { email, password }); },
  register(name, email, password) { return this.post('/auth/register', { name, email, password }); },
  getMe() { return this.get('/auth/me'); },
  updateProfile(data) { return this.put('/auth/me', data); },
  changePassword(currentPassword, newPassword) {
    return this.put('/auth/password', { currentPassword, newPassword });
  },

  // Transactions
  getTransactions(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.get(`/transactions${qs ? '?' + qs : ''}`);
  },
  createTransaction(data) { return this.post('/transactions', data); },
  updateTransaction(id, data) { return this.put(`/transactions/${id}`, data); },
  deleteTransaction(id) { return this.delete(`/transactions/${id}`); },
  bulkDeleteTransactions(ids) { return this.post('/transactions/bulk', { ids }); },

  // Categories
  getCategories() { return this.get('/categories'); },
  createCategory(data) { return this.post('/categories', data); },
  updateCategory(id, data) { return this.put(`/categories/${id}`, data); },
  deleteCategory(id) { return this.delete(`/categories/${id}`); },

  // Budgets
  getBudgets(month, year) { return this.get(`/budgets?month=${month}&year=${year}`); },
  saveBudget(data) { return this.post('/budgets', data); },
  deleteBudget(id) { return this.delete(`/budgets/${id}`); },

  // Analytics
  getSummary() { return this.get('/analytics/summary'); },
  getTrends(months = 6) { return this.get(`/analytics/trends?months=${months}`); },
  getCategoryBreakdown(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.get(`/analytics/categories${qs ? '?' + qs : ''}`);
  },
  getDailyExpenses(month, year) { return this.get(`/analytics/daily?month=${month}&year=${year}`); },
  getTopCategories(limit = 5) { return this.get(`/analytics/top-categories?limit=${limit}`); },
  getPaymentMethods() { return this.get('/analytics/payment-methods'); }
};