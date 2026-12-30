function showAuthView() {
  document.getElementById('authView').classList.remove('hidden');
  document.getElementById('dashboardView').classList.add('hidden');
}

function showDashboardView() {
  document.getElementById('authView').classList.add('hidden');
  document.getElementById('dashboardView').classList.remove('hidden');
}

function initAuth() {
  // Tab switching
  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('loginForm').classList.toggle('hidden', target !== 'login');
      document.getElementById('registerForm').classList.toggle('hidden', target !== 'register');
      document.getElementById('authError').classList.add('hidden');
    });
  });

  // Login
  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    try {
      btn.disabled = true;
      btn.textContent = 'Logging in...';
      const data = await Api.login(email, password);
      Api.setToken(data.token);
      Api.setUser(data.user);
      Utils.showToast('Welcome back!', 'success');
      showDashboardView();
      await initDashboard();
    } catch (err) {
      Utils.showError('authError', err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Login';
    }
  });

  // Register
  document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const name = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;

    try {
      btn.disabled = true;
      btn.textContent = 'Creating account...';
      const data = await Api.register(name, email, password);
      Api.setToken(data.token);
      Api.setUser(data.user);
      Utils.showToast('Account created successfully!', 'success');
      showDashboardView();
      await initDashboard();
    } catch (err) {
      Utils.showError('authError', err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  });

  // Logout
  document.getElementById('logoutBtn').addEventListener('click', () => {
    Api.clearToken();
    location.reload();
  });

  // Auto login
  if (Api.getToken()) {
    Api.getMe()
      .then(data => {
        Api.setUser(data.user);
        showDashboardView();
        initDashboard();
      })
      .catch(() => {
        Api.clearToken();
        showAuthView();
      });
  } else {
    showAuthView();
  }
}

document.addEventListener('DOMContentLoaded', initAuth);