/* ============================================================
   COZY COFFEE — App Shell, Auth Guard, Router & Bootstrap
   ============================================================ */
window.CC = window.CC || {};

(function (CC) {
  'use strict';

  const SESSION_KEY = 'cozy_coffee_session_user_id';
  const ROUTE_KEY = 'cozy_coffee_last_route';

  const ROUTES = [
    { id: 'dashboard', section: 'Utama', label: 'Dashboard', icon: 'dashboard', title: 'Dashboard', subtitle: 'Ringkasan keuangan, penjualan & stok hari ini', roles: ['admin'], render: (c) => CC.Views.renderDashboard(c) },
    { id: 'pos', section: 'Utama', label: 'Kasir (POS)', icon: 'pos', title: 'Kasir (POS)', subtitle: 'Layani pesanan pelanggan & cetak struk', roles: ['admin', 'kasir'], render: (c) => CC.Views.renderPOS(c) },
    { id: 'transactions', section: 'Utama', label: 'Riwayat Transaksi', icon: 'history', title: 'Riwayat Transaksi', subtitle: 'Daftar seluruh transaksi penjualan tersimpan', roles: ['admin', 'kasir'], render: (c) => CC.Views.renderTransactions(c) },

    { id: 'incomes', section: 'Keuangan', label: 'Pemasukan', icon: 'income', title: 'Manajemen Pemasukan', subtitle: 'Pemasukan otomatis dari transaksi penjualan', roles: ['admin'], render: (c) => CC.Views.renderIncomes(c) },
    { id: 'expenses', section: 'Keuangan', label: 'Pengeluaran', icon: 'expense', title: 'Manajemen Pengeluaran', subtitle: 'Catat & pantau seluruh biaya operasional', roles: ['admin'], render: (c) => CC.Views.renderExpenses(c) },
    { id: 'reports', section: 'Keuangan', label: 'Laporan Laba Rugi', icon: 'report', title: 'Laporan Pendapatan & Keuntungan', subtitle: 'Analisis laba bersih harian, bulanan & periode', roles: ['admin'], render: (c) => CC.Views.renderReports(c) },

    { id: 'inventory', section: 'Inventaris & Menu', label: 'Stok Bahan Baku', icon: 'inventory', title: 'Manajemen Stok Bahan Baku', subtitle: 'Pantau persediaan, restok & riwayat keluar masuk', roles: ['admin'], badgeId: 'low-stock', render: (c) => CC.Views.renderInventory(c) },
    { id: 'products', section: 'Inventaris & Menu', label: 'Menu & Produk', icon: 'products', title: 'Manajemen Menu & Produk', subtitle: 'Atur katalog menu, harga, foto & resep bahan baku', roles: ['admin'], render: (c) => CC.Views.renderProducts(c) },

    { id: 'excel', section: 'Sistem', label: 'Integrasi Excel', icon: 'download', title: 'Integrasi Microsoft Excel (.xlsx)', subtitle: 'Export multi-sheet, Dashboard berformula, import & riwayat sinkronisasi', roles: ['admin'], render: (c) => CC.Views.renderExcelHub(c) },
    { id: 'settings', section: 'Sistem', label: 'Akun & Pengaturan', icon: 'settings', title: 'Akun & Pengaturan', subtitle: 'Kelola akun kasir, profil toko & backup database', roles: ['admin'], render: (c) => CC.Views.renderSettings(c) }
  ];

  let currentUser = null;
  let currentRoute = null;
  let lowStockCount = 0;

  function getCurrentUser() { return currentUser; }

  function allowedRoutes() {
    if (!currentUser) return [];
    return ROUTES.filter(r => r.roles.includes(currentUser.role));
  }

  function closeMobileSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-backdrop').classList.remove('show');
  }

  function renderSidebar() {
    const nav = document.getElementById('sidebar-nav');
    const items = allowedRoutes();
    const sections = {};
    items.forEach(it => {
      if (!sections[it.section]) sections[it.section] = [];
      sections[it.section].push(it);
    });

    nav.innerHTML = Object.entries(sections).map(([secName, list]) => `
      <div class="nav-section-label">${CC.esc(secName)}</div>
      ${list.map(r => `
        <button type="button" class="nav-item ${currentRoute === r.id ? 'active' : ''}" data-route="${r.id}">
          ${CC.icon(r.icon, 18)}
          <span>${CC.esc(r.label)}</span>
          ${r.badgeId === 'low-stock' && lowStockCount > 0 ? `<span class="nav-badge">${lowStockCount}</span>` : ''}
        </button>
      `).join('')}
    `).join('');

    nav.querySelectorAll('[data-route]').forEach(btn => {
      btn.addEventListener('click', () => {
        navigate(btn.dataset.route);
        closeMobileSidebar();
      });
    });

    const initials = (currentUser.name || 'U').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
    document.getElementById('sidebar-user-avatar').textContent = initials;
    document.getElementById('sidebar-user-name').textContent = currentUser.name;
    document.getElementById('sidebar-user-role').textContent = currentUser.role === 'admin' ? 'Administrator' : 'Kasir';
  }

  async function refreshAlerts() {
    try {
      const lows = await CC.DB.getLowStockIngredients();
      lowStockCount = lows.length;
      const alertBtn = document.getElementById('stock-alert-btn');
      const countEl = document.getElementById('stock-alert-count');
      if (currentUser && currentUser.role === 'admin' && lowStockCount > 0) {
        alertBtn.classList.remove('hidden');
        countEl.textContent = String(lowStockCount);
      } else {
        alertBtn.classList.add('hidden');
      }
      if (currentUser) renderSidebar();
    } catch (e) { /* ignore */ }
  }

  async function navigate(routeId) {
    if (!currentUser) return;
    const allowed = allowedRoutes();
    let target = allowed.find(r => r.id === routeId);
    if (!target) {
      target = allowed[0];
    }
    if (!target) return;

    currentRoute = target.id;
    try { localStorage.setItem(ROUTE_KEY, target.id); } catch (e) {}

    document.getElementById('page-title').textContent = target.title;
    document.getElementById('page-subtitle').textContent = target.subtitle;

    const quickPos = document.getElementById('quick-pos-btn');
    if (target.id === 'pos') quickPos.classList.add('hidden');
    else quickPos.classList.remove('hidden');

    renderSidebar();

    const content = document.getElementById('page-content');
    content.innerHTML = `<div class="empty-state" style="padding:60px 20px;">${CC.icon('coffee', 32)}<p>Memuat halaman...</p></div>`;
    try {
      await target.render(content);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (err) {
      console.error(err);
      content.innerHTML = `<div class="card"><div class="card-body text-danger"><strong>Gagal memuat halaman:</strong> ${CC.esc(err.message)}</div></div>`;
    }
  }

  function showAppShell(user) {
    currentUser = user;
    try { localStorage.setItem(SESSION_KEY, user.id); } catch (e) {}
    document.getElementById('login-view').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');

    document.getElementById('brand-logo-icon').innerHTML = CC.icon('coffee', 22);
    document.getElementById('menu-toggle-btn').innerHTML = CC.icon('menu', 20);
    document.getElementById('sidebar-close-btn').innerHTML = CC.icon('x', 18);
    document.getElementById('logout-btn').innerHTML = CC.icon('logout', 17);
    document.getElementById('stock-alert-icon').innerHTML = CC.icon('bell', 18);
    document.getElementById('quick-pos-btn').innerHTML = `${CC.icon('pos', 15)} Buka Kasir`;
    document.getElementById('topbar-date').textContent = CC.formatDateLongID(new Date());

    refreshAlerts();

    const savedRoute = localStorage.getItem(ROUTE_KEY);
    const defaultRoute = user.role === 'admin' ? 'dashboard' : 'pos';
    navigate(savedRoute || defaultRoute);
  }

  function showLoginScreen() {
    currentUser = null;
    currentRoute = null;
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
    document.getElementById('app-shell').classList.add('hidden');
    document.getElementById('login-view').classList.remove('hidden');
    CC.Views.renderLogin((user) => {
      CC.toast(`Selamat datang, ${user.name}!`, 'success');
      showAppShell(user);
    });
  }

  function bindGlobalEvents() {
    document.getElementById('menu-toggle-btn').addEventListener('click', () => {
      document.getElementById('sidebar').classList.add('open');
      document.getElementById('sidebar-backdrop').classList.add('show');
    });
    document.getElementById('sidebar-close-btn').addEventListener('click', closeMobileSidebar);
    document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileSidebar);

    document.getElementById('logout-btn').addEventListener('click', async () => {
      const ok = await CC.confirmDialog({
        title: 'Keluar dari Aplikasi',
        message: 'Apakah Anda yakin ingin keluar dari akun Cozy Coffee?',
        confirmText: 'Ya, Keluar'
      });
      if (ok) {
        CC.toast('Anda telah keluar dari aplikasi.', 'info');
        showLoginScreen();
      }
    });

    document.getElementById('stock-alert-btn').addEventListener('click', () => navigate('inventory'));
    document.getElementById('quick-pos-btn').addEventListener('click', () => navigate('pos'));

    // Re-render responsive canvas charts on window resize
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (currentRoute === 'dashboard' || currentRoute === 'reports') {
          const content = document.getElementById('page-content');
          const r = ROUTES.find(x => x.id === currentRoute);
          if (r && content) r.render(content);
        }
      }, 220);
    });
  }

  async function bootstrap() {
    try {
      await CC.DB.open();
      await CC.Seed.seedIfEmpty(false);
      bindGlobalEvents();

      // Restore session if user is still valid
      let restoredUser = null;
      try {
        const sid = localStorage.getItem(SESSION_KEY);
        if (sid) {
          const u = await CC.DB.getById('users', sid);
          if (u && u.active !== false) restoredUser = u;
        }
      } catch (e) {}

      document.getElementById('app-loader').classList.add('hidden');
      if (restoredUser) showAppShell(restoredUser);
      else showLoginScreen();
    } catch (err) {
      document.getElementById('app-loader').innerHTML = `
        <div class="loader-card">
          <h2 style="color:var(--danger);">Gagal Membuka Aplikasi</h2>
          <p>${CC.esc(err.message)}</p>
        </div>
      `;
    }
  }

  CC.App = {
    navigate,
    getCurrentUser,
    refreshAlerts
  };

  document.addEventListener('DOMContentLoaded', bootstrap);
})(window.CC);
