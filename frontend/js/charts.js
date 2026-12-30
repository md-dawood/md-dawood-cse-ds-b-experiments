const Charts = {
  instances: {},

  destroy(id) {
    if (this.instances[id]) {
      this.instances[id].destroy();
      delete this.instances[id];
    }
  },

  async renderTrendChart() {
    try {
      const data = await Api.getTrends(6);
      const labels = data.trends.map(t => t.label);
      const incomes = data.trends.map(t => t.income);
      const expenses = data.trends.map(t => t.expense);

      this.destroy('trendChart');
      const ctx = document.getElementById('trendChart').getContext('2d');

      this.instances.trendChart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Income',
              data: incomes,
              backgroundColor: 'rgba(16, 185, 129, 0.8)',
              borderColor: '#10b981',
              borderWidth: 1,
              borderRadius: 6
            },
            {
              label: 'Expense',
              data: expenses,
              backgroundColor: 'rgba(239, 68, 68, 0.8)',
              borderColor: '#ef4444',
              borderWidth: 1,
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { usePointStyle: true, padding: 16 } },
            tooltip: {
              callbacks: {
                label: (ctx) => `${ctx.dataset.label}: ₹${ctx.parsed.y.toLocaleString('en-IN')}`
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                callback: (v) => '₹' + v.toLocaleString('en-IN')
              }
            }
          }
        }
      });
    } catch (err) {
      console.error('Trend chart error:', err);
    }
  },

  async renderCategoryChart() {
    try {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();

      const data = await Api.getCategoryBreakdown({ type: 'expense', startDate: start, endDate: end });

      if (!data.breakdown || data.breakdown.length === 0) {
        this.destroy('categoryChart');
        const wrapper = document.querySelector('#categoryChart').parentElement;
        wrapper.innerHTML = '<p class="text-center muted" style="padding:60px 0">No expense data this month</p>';
        return;
      }

      const labels = data.breakdown.map(d => d.category);
      const values = data.breakdown.map(d => d.total);

      const colors = [
        '#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6',
        '#ef4444', '#8b5cf6', '#14b8a6', '#eab308', '#f97316'
      ];

      this.destroy('categoryChart');
      const ctx = document.getElementById('categoryChart').getContext('2d');

      this.instances.categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [{
            data: values,
            backgroundColor: colors.slice(0, labels.length),
            borderWidth: 2,
            borderColor: '#fff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'right', labels: { usePointStyle: true, padding: 12, font: { size: 12 } } },
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                  const pct = ((ctx.parsed / total) * 100).toFixed(1);
                  return `${ctx.label}: ₹${ctx.parsed.toLocaleString('en-IN')} (${pct}%)`;
                }
              }
            }
          }
        }
      });
    } catch (err) {
      console.error('Category chart error:', err);
    }
  },

  async renderDailyChart() {
    try {
      const now = new Date();
      const data = await Api.getDailyExpenses(now.getMonth() + 1, now.getFullYear());

      this.destroy('dailyChart');
      const ctx = document.getElementById('dailyChart').getContext('2d');

      this.instances.dailyChart = new Chart(ctx, {
        type: 'line',
        data: {
          labels: data.daily.map(d => d.day),
          datasets: [{
            label: 'Daily Expense',
            data: data.daily.map(d => d.amount),
            borderColor: '#6366f1',
            backgroundColor: 'rgba(99, 102, 241, 0.1)',
            fill: true,
            tension: 0.4,
            pointRadius: 3,
            pointHoverRadius: 6
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: { callback: (v) => '₹' + v.toLocaleString('en-IN') }
            }
          }
        }
      });
    } catch (err) {
      console.error('Daily chart error:', err);
    }
  },

  async renderPaymentChart() {
    try {
      const data = await Api.getPaymentMethods();

      if (!data.methods || data.methods.length === 0) {
        this.destroy('paymentChart');
        const wrapper = document.querySelector('#paymentChart').parentElement;
        wrapper.innerHTML = '<p class="text-center muted" style="padding:60px 0">No payment data yet</p>';
        return;
      }

      const labels = data.methods.map(m => (m._id || 'other').charAt(0).toUpperCase() + (m._id || 'other').slice(1));
      const values = data.methods.map(m => m.total);
      const colors = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#3b82f6', '#8b5cf6'];

      this.destroy('paymentChart');
      const ctx = document.getElementById('paymentChart').getContext('2d');

      this.instances.paymentChart = new Chart(ctx, {
        type: 'pie',
        data: {
          labels,
          datasets: [{
            data: values,
            backgroundColor: colors.slice(0, labels.length),
            borderWidth: 2,
            borderColor: '#fff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { usePointStyle: true, padding: 16 } },
            tooltip: {
              callbacks: {
                label: (ctx) => `${ctx.label}: ₹${ctx.parsed.toLocaleString('en-IN')}`
              }
            }
          }
        }
      });
    } catch (err) {
      console.error('Payment chart error:', err);
    }
  }
};