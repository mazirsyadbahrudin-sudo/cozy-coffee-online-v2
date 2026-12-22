/* ============================================================
   COZY COFFEE — Core Views: Login, Dashboard, POS & Receipt
   ============================================================ */
window.CC = window.CC || {};

(function (CC) {
  'use strict';

  // ---------------- LOGIN VIEW ----------------
  function renderLogin(onSuccess) {
    const el = document.getElementById('login-view');
    el.innerHTML = `
      <div class="login-hero">
        <div class="login-hero-brand">
          <div class="login-hero-logo">${CC.icon('coffee', 26)}</div>
          <div>
            <span>COZY COFFEE</span>
            <small>POS & Manajemen Coffee Shop</small>
          </div>
        </div>
        <div class="login-hero-content">
          <h1>Kelola Coffee Shop Lebih Hangat, Rapi & Terintegrasi.</h1>
          <p>Satu aplikasi kasir modern untuk mencatat penjualan, memantau pemasukan & pengeluaran, menghitung keuntungan bersih, hingga mengontrol stok bahan baku otomatis berdasarkan resep menu.</p>
          <div class="login-features">
            <div class="login-feature-item">${CC.icon('pos', 18)} Kasir POS Cepat & QRIS</div>
            <div class="login-feature-item">${CC.icon('report', 18)} Laporan Laba Otomatis</div>
            <div class="login-feature-item">${CC.icon('inventory', 18)} Resep & Potong Stok</div>
            <div class="login-feature-item">${CC.icon('shield', 18)} Akses Admin & Kasir</div>
          </div>
        </div>
        <div class="login-hero-footer">
          <span>© 2026 Cozy Coffee</span>
          <span>Data tersimpan lokal di browser (IndexedDB)</span>
        </div>
      </div>

      <div class="login-panel">
        <div class="login-card">
          <div class="flex items-center gap-2 mb-2" style="color:var(--coffee-700);">
            ${CC.icon('coffee', 22)}
            <span style="font-family:var(--font-display);font-weight:700;letter-spacing:0.06em;font-size:15px;">COZY COFFEE</span>
          </div>
          <h2>Selamat Datang</h2>
          <p class="login-desc">Silakan masuk dengan akun Admin atau Kasir Anda.</p>

          <div id="login-error" class="login-error hidden"></div>

          <form id="login-form" autocomplete="off">
            <div class="form-group">
              <label class="form-label" for="login-username">Username</label>
              <input id="login-username" type="text" class="form-control" placeholder="Masukkan username" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="login-password">Password</label>
              <input id="login-password" type="password" class="form-control" placeholder="Masukkan password" required />
            </div>
            <button type="submit" class="btn btn-primary btn-lg btn-block mt-2" id="login-submit-btn">
              ${CC.icon('check', 18)} Masuk ke Aplikasi
            </button>
          </form>

          <div class="login-demo-box">
            <div class="login-demo-title">Akun Demo (Klik untuk mengisi)</div>
            <div class="demo-cred-row">
              <button type="button" class="demo-cred-btn" data-u="admin" data-p="admin123">
                <strong>Admin (Owner)</strong>
                <span>admin / admin123</span>
              </button>
              <button type="button" class="demo-cred-btn" data-u="kasir" data-p="kasir123">
                <strong>Kasir (Barista)</strong>
                <span>kasir / kasir123</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    el.querySelectorAll('.demo-cred-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('login-username').value = btn.dataset.u;
        document.getElementById('login-password').value = btn.dataset.p;
        document.getElementById('login-error').classList.add('hidden');
      });
    });

    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('login-error');
      const username = document.getElementById('login-username').value.trim().toLowerCase();
      const password = document.getElementById('login-password').value;

      if (!username || !password) {
        errBox.textContent = 'Username dan password wajib diisi.';
        errBox.classList.remove('hidden');
        return;
      }

      const submitBtn = document.getElementById('login-submit-btn');
      submitBtn.disabled = true;
      try {
        const users = await CC.DB.getAll('users');
        const user = users.find(u => u.username.toLowerCase() === username);
        if (!user) {
          errBox.textContent = 'Username tidak ditemukan.';
          errBox.classList.remove('hidden');
          return;
        }
        if (user.active === false) {
          errBox.textContent = 'Akun ini sedang dinonaktifkan oleh Admin.';
          errBox.classList.remove('hidden');
          return;
        }
        const hash = await CC.hashPassword(password, user.salt);
        if (hash !== user.passwordHash) {
          errBox.textContent = 'Password yang Anda masukkan salah.';
          errBox.classList.remove('hidden');
          return;
        }
        errBox.classList.add('hidden');
        onSuccess(user);
      } catch (err) {
        errBox.textContent = 'Terjadi kesalahan saat masuk: ' + err.message;
        errBox.classList.remove('hidden');
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  // ---------------- DASHBOARD VIEW ----------------
  let dashRangeDays = 14;

  async function renderDashboard(container) {
    const [txs, txItems, incomes, expenses, ingredients] = await Promise.all([
      CC.DB.getAll('transactions'),
      CC.DB.getAll('transaction_items'),
      CC.DB.getAll('incomes'),
      CC.DB.getAll('expenses'),
      CC.DB.getAll('ingredients')
    ]);

    const today = CC.getTodayISO();
    const curMonth = CC.getMonthKey(today);

    const sum = (arr, fn) => arr.reduce((s, x) => s + (Number(fn(x)) || 0), 0);

    // Today stats
    const todayIncomes = incomes.filter(i => i.date === today);
    const todayExpenses = expenses.filter(e => e.date === today);
    const todayTxs = txs.filter(t => t.date === today);

    const incToday = sum(todayIncomes, i => i.amount);
    const expToday = sum(todayExpenses, e => e.amount);
    const netToday = incToday - expToday;
    const countToday = todayTxs.length;

    // Month stats
    const monthIncomes = incomes.filter(i => CC.getMonthKey(i.date) === curMonth);
    const monthExpenses = expenses.filter(e => CC.getMonthKey(e.date) === curMonth);

    const incMonth = sum(monthIncomes, i => i.amount);
    const expMonth = sum(monthExpenses, e => e.amount);
    const netMonth = incMonth - expMonth;
    const marginMonth = incMonth > 0 ? ((netMonth / incMonth) * 100).toFixed(1) : '0.0';

    // Top Selling Products (this month, fallback all)
    const prodStatsMap = {};
    const monthTxItems = txItems.filter(it => CC.getMonthKey(it.date) === curMonth);
    (monthTxItems.length ? monthTxItems : txItems).forEach(it => {
      if (!prodStatsMap[it.productId]) {
        prodStatsMap[it.productId] = { name: it.productName, qty: 0, revenue: 0 };
      }
      prodStatsMap[it.productId].qty += Number(it.qty) || 0;
      prodStatsMap[it.productId].revenue += Number(it.subtotal) || 0;
    });
    const topProducts = Object.values(prodStatsMap).sort((a, b) => b.qty - a.qty).slice(0, 5);
    const maxQty = topProducts.length ? topProducts[0].qty : 1;

    // Low Stock Ingredients
    const lowStock = ingredients
      .filter(i => Number(i.stock) <= Number(i.minStock))
      .sort((a, b) => (a.stock / Math.max(1, a.minStock)) - (b.stock / Math.max(1, b.minStock)));

    // Daily Chart Data
    const dailyLabels = [];
    const dailyInc = [];
    const dailyExp = [];
    for (let d = dashRangeDays - 1; d >= 0; d--) {
      const iso = CC.shiftDateISO(today, -d);
      const dt = CC.parseISODate(iso);
      dailyLabels.push(`${dt.getDate()}/${dt.getMonth() + 1}`);
      dailyInc.push(sum(incomes.filter(i => i.date === iso), i => i.amount));
      dailyExp.push(sum(expenses.filter(e => e.date === iso), e => e.amount));
    }

    // Monthly Chart Data (6 bulan terakhir)
    const monthlyLabels = [];
    const monthlyNet = [];
    for (let m = 5; m >= 0; m--) {
      const mk = CC.shiftMonthKey(curMonth, -m);
      monthlyLabels.push(CC.getMonthLabelID(mk, true).split(' ')[0]);
      const mi = sum(incomes.filter(i => CC.getMonthKey(i.date) === mk), i => i.amount);
      const me = sum(expenses.filter(e => CC.getMonthKey(e.date) === mk), e => e.amount);
      monthlyNet.push(mi - me);
    }

    container.innerHTML = `
      <div class="section-label">${CC.icon('calendar', 14)} Ringkasan Hari Ini (${CC.formatDateID(today)})</div>
      <div class="kpi-grid mb-3">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Pemasukan Hari Ini</span>
            <div class="kpi-icon success">${CC.icon('arrowDownLeft', 19)}</div>
          </div>
          <div class="kpi-value">${CC.formatRupiah(incToday)}</div>
          <div class="kpi-meta">${todayIncomes.length} transaksi masuk</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Pengeluaran Hari Ini</span>
            <div class="kpi-icon danger">${CC.icon('arrowUpRight', 19)}</div>
          </div>
          <div class="kpi-value">${CC.formatRupiah(expToday)}</div>
          <div class="kpi-meta">${todayExpenses.length} catatan pengeluaran</div>
        </div>
        <div class="kpi-card hero">
          <div class="kpi-top">
            <span class="kpi-label">Pendapatan Bersih Hari Ini</span>
            <div class="kpi-icon">${CC.icon('wallet', 19)}</div>
          </div>
          <div class="kpi-value">${CC.formatRupiah(netToday)}</div>
          <div class="kpi-meta">Pemasukan − Pengeluaran</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Total Transaksi Hari Ini</span>
            <div class="kpi-icon coffee">${CC.icon('pos', 19)}</div>
          </div>
          <div class="kpi-value">${countToday}</div>
          <div class="kpi-meta">${sum(todayTxs, t => t.itemCount)} item terjual</div>
        </div>
      </div>

      <div class="section-label">${CC.icon('report', 14)} Ringkasan Bulan Ini (${CC.getMonthLabelID(curMonth)})</div>
      <div class="kpi-grid-3 mb-3">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Pemasukan Bulan Ini</span>
            <div class="kpi-icon success">${CC.icon('trendingUp', 19)}</div>
          </div>
          <div class="kpi-value">${CC.formatRupiah(incMonth)}</div>
          <div class="kpi-meta">${monthIncomes.length} transaksi penjualan</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Pengeluaran Bulan Ini</span>
            <div class="kpi-icon danger">${CC.icon('trendingDown', 19)}</div>
          </div>
          <div class="kpi-value">${CC.formatRupiah(expMonth)}</div>
          <div class="kpi-meta">${monthExpenses.length} catatan biaya</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Pendapatan Bersih Bulan Ini</span>
            <div class="kpi-icon ${netMonth >= 0 ? 'coffee' : 'danger'}">${CC.icon('award', 19)}</div>
          </div>
          <div class="kpi-value ${netMonth >= 0 ? 'text-coffee' : 'text-danger'}">${CC.formatRupiah(netMonth)}</div>
          <div class="kpi-meta">Margin keuntungan ${marginMonth.replace('.', ',')}%</div>
        </div>
      </div>

      <div class="dash-charts-grid mb-3">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">${CC.icon('report', 18)} Pemasukan & Pengeluaran Harian</div>
              <div class="card-subtitle">Perbandingan arus kas ${dashRangeDays} hari terakhir</div>
            </div>
            <div class="tab-pills">
              <button type="button" class="tab-pill ${dashRangeDays === 7 ? 'active' : ''}" data-days="7">7 Hari</button>
              <button type="button" class="tab-pill ${dashRangeDays === 14 ? 'active' : ''}" data-days="14">14 Hari</button>
            </div>
          </div>
          <div class="card-body">
            <div class="chart-legend mb-2">
              <span class="legend-item"><span class="legend-dot" style="background:#5E3A26"></span> Pemasukan</span>
              <span class="legend-item"><span class="legend-dot" style="background:#D99B66"></span> Pengeluaran</span>
            </div>
            <div class="chart-wrap"><canvas id="dash-daily-chart"></canvas></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">${CC.icon('trendingUp', 18)} Tren Pendapatan Bulanan</div>
              <div class="card-subtitle">Pendapatan bersih 6 bulan terakhir</div>
            </div>
          </div>
          <div class="card-body">
            <div class="chart-legend mb-2">
              <span class="legend-item"><span class="legend-dot" style="background:#2A7B56"></span> Pendapatan Bersih</span>
            </div>
            <div class="chart-wrap"><canvas id="dash-monthly-chart"></canvas></div>
          </div>
        </div>
      </div>

      <div class="dash-bottom-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">${CC.icon('award', 18)} Produk Paling Laris</div>
              <div class="card-subtitle">Berdasarkan jumlah terjual bulan ini</div>
            </div>
            <button type="button" class="btn btn-soft btn-xs" id="dash-goto-products">Kelola Menu</button>
          </div>
          <div class="card-body">
            ${topProducts.length ? `
              <div class="top-product-list">
                ${topProducts.map((p, i) => `
                  <div class="top-product-item">
                    <div class="rank-num ${i < 3 ? 'top' + (i + 1) : ''}">${i + 1}</div>
                    <div class="top-prod-info">
                      <div class="top-prod-name">${CC.esc(p.name)}</div>
                      <div class="top-prod-bar-track">
                        <div class="top-prod-bar-fill" style="width:${Math.max(8, Math.round((p.qty / maxQty) * 100))}%"></div>
                      </div>
                    </div>
                    <div class="top-prod-stats">
                      <strong>${p.qty} terjual</strong>
                      <span>${CC.formatRupiah(p.revenue)}</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="empty-state">${CC.icon('coffee', 40)}<h4>Belum Ada Penjualan</h4><p>Mulai transaksi melalui halaman Kasir POS.</p></div>`}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">${CC.icon('alert', 18)} Notifikasi Stok Bahan Baku</div>
              <div class="card-subtitle">${lowStock.length} bahan perlu segera diisi ulang</div>
            </div>
            <button type="button" class="btn btn-soft btn-xs" id="dash-goto-stock">Lihat Semua Stok</button>
          </div>
          <div class="card-body">
            ${lowStock.length ? `
              <div class="alert-stock-list">
                ${lowStock.slice(0, 6).map(ing => {
                  const st = CC.getStockStatus(ing.stock, ing.minStock);
                  return `
                    <div class="stock-alert-item ${st.key === 'empty' ? 'danger' : 'warning'}">
                      <div class="stock-alert-info">
                        <strong>${CC.esc(ing.name)}</strong>
                        <span>Sisa: <b>${CC.formatStockQty(ing.stock, ing.unit)}</b> (Min: ${CC.formatStockQty(ing.minStock, ing.unit)})</span>
                      </div>
                      <span class="badge ${st.badge}"><span class="badge-dot"></span>${st.label}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `<div class="empty-state">${CC.icon('check', 40)}<h4>Semua Stok Aman</h4><p>Tidak ada bahan baku di bawah batas minimum.</p></div>`}
          </div>
        </div>
      </div>
    `;

    // Bind interactive controls
    container.querySelectorAll('[data-days]').forEach(btn => {
      btn.addEventListener('click', () => {
        dashRangeDays = Number(btn.dataset.days);
        renderDashboard(container);
      });
    });
    const gp = document.getElementById('dash-goto-products');
    if (gp) gp.onclick = () => CC.App.navigate('products');
    const gs = document.getElementById('dash-goto-stock');
    if (gs) gs.onclick = () => CC.App.navigate('inventory');

    // Render charts after layout paint
    requestAnimationFrame(() => {
      CC.Charts.renderGroupedBar('dash-daily-chart', {
        labels: dailyLabels,
        series: [
          { label: 'Pemasukan', data: dailyInc, color: '#5E3A26' },
          { label: 'Pengeluaran', data: dailyExp, color: '#D99B66' }
        ]
      });
      CC.Charts.renderAreaLine('dash-monthly-chart', {
        labels: monthlyLabels,
        data: monthlyNet,
        label: 'Pendapatan Bersih',
        color: '#2A7B56',
        fillColor: 'rgba(42, 123, 86, 0.16)'
      });
    });
  }

  // ---------------- RECEIPT MODAL & PRINT ----------------
  async function openReceiptModal(tx, items) {
    const settings = await CC.DB.getSettings();
    const buildReceiptHtml = () => `
      <div class="rc-center">
        <div class="rc-title">${CC.esc(settings.storeName.toUpperCase())}</div>
        <div>${CC.esc(settings.address)}</div>
        <div>Telp: ${CC.esc(settings.phone)}</div>
      </div>
      <div class="rc-divider"></div>
      <div class="rc-row"><span>No</span><span>${CC.esc(tx.invoiceNo)}</span></div>
      <div class="rc-row"><span>Tanggal</span><span>${CC.formatDateTimeID(tx.createdAt)}</span></div>
      <div class="rc-row"><span>Kasir</span><span>${CC.esc(tx.cashierName)}</span></div>
      <div class="rc-row"><span>Metode</span><span>${CC.esc(tx.paymentMethod)}</span></div>
      <div class="rc-divider"></div>
      ${items.map(it => `
        <div style="font-weight:700;">${CC.esc(it.productName)}</div>
        <div class="rc-row rc-item-sub">
          <span>${it.qty} x ${CC.formatRupiah(it.unitPrice)}</span>
          <span>${CC.formatRupiah(it.subtotal)}</span>
        </div>
      `).join('')}
      <div class="rc-divider"></div>
      <div class="rc-row"><span>Subtotal</span><span>${CC.formatRupiah(tx.subtotal)}</span></div>
      ${tx.discountAmount > 0 ? `<div class="rc-row" style="color:var(--danger);"><span>Diskon</span><span>- ${CC.formatRupiah(tx.discountAmount)}</span></div>` : ''}
      <div class="rc-row bold" style="margin-top:4px;"><span>TOTAL</span><span>${CC.formatRupiah(tx.total)}</span></div>
      <div class="rc-row"><span>${tx.paymentMethod === 'Tunai' ? 'Tunai' : 'QRIS Dibayar'}</span><span>${CC.formatRupiah(tx.cashPaid)}</span></div>
      <div class="rc-row"><span>Kembalian</span><span>${CC.formatRupiah(tx.changeAmount)}</span></div>
      ${tx.note ? `<div class="rc-divider"></div><div style="font-size:11px;">Catatan: ${CC.esc(tx.note)}</div>` : ''}
      <div class="rc-divider"></div>
      <div class="rc-center">
        <div>${CC.esc(settings.receiptFooter)}</div>
        <div style="font-size:10.5px;color:#7A6659;margin-top:2px;">${CC.esc(settings.tagline)}</div>
      </div>
    `;

    CC.openModal({
      title: 'Struk Transaksi',
      size: 'sm',
      bodyHtml: `<div class="receipt-paper">${buildReceiptHtml()}</div>`,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="rc-dl-png">${CC.icon('download', 16)} Unduh Struk</button>
        <button type="button" class="btn btn-primary" id="rc-print">${CC.icon('printer', 16)} Cetak Struk</button>
      `,
      onOpen: () => {
        document.getElementById('rc-dl-png').onclick = () => {
          CC.downloadReceiptPNG(tx, items, settings);
          CC.toast('Struk berhasil diunduh sebagai gambar PNG.', 'success');
        };
        document.getElementById('rc-print').onclick = () => {
          const printArea = document.getElementById('print-area');
          printArea.innerHTML = `<div class="print-receipt">${buildReceiptHtml()}</div>`;
          window.print();
        };
      }
    });
  }

  // ---------------- POS (KASIR) VIEW ----------------
  const posState = {
    search: '',
    categoryId: 'all',
    cart: [], // { productId, name, price, image, qty }
    discountType: 'nominal',
    discountValue: 0,
    paymentMethod: 'Tunai',
    cashPaid: 0,
    note: ''
  };

  async function renderPOS(container) {
    const [categories, products, recipes, ingredients, settings] = await Promise.all([
      CC.DB.getAll('categories'),
      CC.DB.getAll('products'),
      CC.DB.getAll('recipes'),
      CC.DB.getAll('ingredients'),
      CC.DB.getSettings()
    ]);

    const catMap = {};
    categories.forEach(c => { catMap[c.id] = c.name; });
    const ingMap = {};
    ingredients.forEach(i => { ingMap[i.id] = i; });

    const computeTotals = () => {
      const subtotal = posState.cart.reduce((s, ci) => s + ci.price * ci.qty, 0);
      const dv = Math.max(0, Number(posState.discountValue) || 0);
      const discountAmount = posState.discountType === 'percent'
        ? Math.round(subtotal * Math.min(100, dv) / 100)
        : Math.min(subtotal, Math.round(dv));
      const total = Math.max(0, subtotal - discountAmount);
      const paid = posState.paymentMethod === 'QRIS' ? total : (Number(posState.cashPaid) || 0);
      const change = paid - total;
      return { subtotal, discountAmount, total, paid, change };
    };

    const drawLayout = () => {
      const filteredProds = products.filter(p => {
        const matchCat = posState.categoryId === 'all' || p.categoryId === posState.categoryId;
        const q = posState.search.trim().toLowerCase();
        const matchSearch = !q || p.name.toLowerCase().includes(q) || (catMap[p.categoryId] || '').toLowerCase().includes(q);
        return matchCat && matchSearch;
      });

      const cartStockCheck = CC.DB.evaluateCartStock(posState.cart, recipes, ingredients);
      const totals = computeTotals();

      container.innerHTML = `
        <div class="pos-layout">
          <div class="pos-catalog">
            <div class="pos-toolbar">
              <div class="input-icon-wrap">
                ${CC.icon('search', 16)}
                <input id="pos-search" type="text" class="form-control" placeholder="Cari menu makanan atau minuman..." value="${CC.esc(posState.search)}" />
              </div>
              <div class="cat-pills">
                <button type="button" class="cat-pill ${posState.categoryId === 'all' ? 'active' : ''}" data-cat="all">Semua Menu</button>
                ${categories.map(c => `
                  <button type="button" class="cat-pill ${posState.categoryId === c.id ? 'active' : ''}" data-cat="${c.id}">${CC.esc(c.name)}</button>
                `).join('')}
              </div>
            </div>

            <div class="pos-grid">
              ${filteredProds.length ? filteredProds.map(p => {
                const maxSrv = CC.DB.computeMaxServings(p.id, recipes, ingMap);
                const inCart = posState.cart.find(ci => ci.productId === p.id);
                const isOut = !p.available || (maxSrv !== null && maxSrv <= 0);
                const stockClass = !p.available ? 'out' : (maxSrv === null ? 'ok' : (maxSrv <= 0 ? 'out' : (maxSrv <= 10 ? 'low' : 'ok')));
                const stockLabel = !p.available ? 'Tidak Tersedia' : (maxSrv === null ? 'Tersedia' : (maxSrv <= 0 ? 'Stok Habis' : `Sisa ~${maxSrv}`));
                return `
                  <button type="button" class="prod-card ${isOut ? 'disabled' : ''}" data-add="${p.id}">
                    <div class="prod-img-wrap">
                      <img src="${p.image || CC.makeProductArt('default')}" alt="${CC.esc(p.name)}" />
                      <span class="prod-cat-badge">${CC.esc(catMap[p.categoryId] || 'Menu')}</span>
                      <span class="prod-stock-badge ${stockClass}">${stockLabel}</span>
                      ${inCart ? `<span class="prod-in-cart-count">${inCart.qty}</span>` : ''}
                    </div>
                    <div class="prod-body">
                      <div class="prod-name">${CC.esc(p.name)}</div>
                      <div class="prod-price">${CC.formatRupiah(p.price)}</div>
                    </div>
                  </button>
                `;
              }).join('') : `<div class="card" style="grid-column:1/-1;"><div class="empty-state">${CC.icon('search', 38)}<h4>Produk Tidak Ditemukan</h4><p>Coba gunakan kata kunci pencarian atau kategori lain.</p></div></div>`}
            </div>
          </div>

          <aside class="pos-cart">
            <div class="cart-header">
              <h3>${CC.icon('cart', 18)} Keranjang <span class="badge badge-coffee">${posState.cart.reduce((s, i) => s + i.qty, 0)}</span></h3>
              ${posState.cart.length ? `<button type="button" class="btn btn-danger-soft btn-xs" id="pos-clear-cart">Kosongkan</button>` : ''}
            </div>

            <div class="cart-items">
              ${posState.cart.length ? posState.cart.map(ci => `
                <div class="cart-item">
                  <img class="cart-item-img" src="${ci.image || CC.makeProductArt('default')}" alt="${CC.esc(ci.name)}" />
                  <div class="cart-item-info">
                    <div class="cart-item-name">${CC.esc(ci.name)}</div>
                    <div class="cart-item-price">${CC.formatRupiah(ci.price)}</div>
                  </div>
                  <div class="qty-control">
                    <button type="button" class="qty-btn" data-dec="${ci.productId}">−</button>
                    <input type="number" class="qty-input" min="1" value="${ci.qty}" data-qty="${ci.productId}" />
                    <button type="button" class="qty-btn" data-inc="${ci.productId}">+</button>
                  </div>
                  <button type="button" class="icon-btn sm danger" data-rm="${ci.productId}" title="Hapus item">${CC.icon('trash', 14)}</button>
                </div>
              `).join('') : `<div class="empty-state" style="padding:32px 12px;">${CC.icon('cart', 38)}<h4>Keranjang Kosong</h4><p>Klik produk di samping untuk menambahkan pesanan.</p></div>`}
            </div>

            <div class="cart-footer">
              ${!cartStockCheck.ok ? `
                <div class="stock-warning-banner">
                  <strong>${CC.icon('alert', 14)} Stok Bahan Baku Kurang:</strong><br/>
                  ${cartStockCheck.shortages.map(s => `• ${CC.esc(s.name)}: butuh ${CC.formatStockQty(s.required, s.unit)}, sisa ${CC.formatStockQty(s.available, s.unit)}`).join('<br/>')}
                </div>
              ` : ''}

              <div class="cart-calc-row">
                <span>Subtotal</span>
                <strong id="pos-subtotal">${CC.formatRupiah(totals.subtotal)}</strong>
              </div>

              <div class="cart-calc-row">
                <span>Diskon</span>
                <div class="discount-row" style="width:190px;">
                  <select id="pos-disc-type" class="form-control">
                    <option value="nominal" ${posState.discountType === 'nominal' ? 'selected' : ''}>Rp</option>
                    <option value="percent" ${posState.discountType === 'percent' ? 'selected' : ''}>%</option>
                  </select>
                  <input id="pos-disc-val" type="number" min="0" class="form-control" placeholder="0" value="${posState.discountValue || ''}" />
                </div>
              </div>

              <div class="cart-calc-row total">
                <span>Total Bayar</span>
                <span id="pos-total">${CC.formatRupiah(totals.total)}</span>
              </div>

              <div class="pay-method-toggle">
                <button type="button" class="pay-method-btn ${posState.paymentMethod === 'Tunai' ? 'active' : ''}" data-pm="Tunai">
                  ${CC.icon('cash', 16)} Tunai
                </button>
                <button type="button" class="pay-method-btn ${posState.paymentMethod === 'QRIS' ? 'active' : ''}" data-pm="QRIS">
                  ${CC.icon('qris', 16)} QRIS
                </button>
              </div>

              ${posState.paymentMethod === 'Tunai' ? `
                <div>
                  <label class="form-label" style="margin-bottom:4px;font-size:12px;">Uang Pelanggan (Rp)</label>
                  <input id="pos-cash-input" type="number" min="0" class="form-control" placeholder="Masukkan nominal..." value="${posState.cashPaid || ''}" />
                  <div class="quick-cash-row mt-1">
                    <button type="button" class="quick-cash-btn" data-cash="exact">Uang Pas</button>
                    <button type="button" class="quick-cash-btn" data-cash="20000">20rb</button>
                    <button type="button" class="quick-cash-btn" data-cash="50000">50rb</button>
                    <button type="button" class="quick-cash-btn" data-cash="100000">100rb</button>
                    <button type="button" class="quick-cash-btn" data-cash="200000">200rb</button>
                  </div>
                </div>
                <div id="pos-change-box" class="change-display ${totals.change < 0 ? 'short' : ''}">
                  <span>${totals.change < 0 ? 'Kurang Bayar' : 'Kembalian'}</span>
                  <span>${CC.formatRupiah(Math.abs(totals.change))}</span>
                </div>
              ` : `
                <div class="qris-box">
                  <div class="qris-mini-code">${CC.makeQrisSvg(50)}</div>
                  <div style="font-size:12px;">
                    <strong style="color:var(--coffee-800);display:block;">QRIS ${CC.esc(settings.storeName)}</strong>
                    <span class="text-muted">${CC.esc(settings.qrisLabel || 'Scan untuk bayar pas')}</span>
                    <div class="fw-700 text-success mt-1">Tagihan: <span id="pos-qris-total">${CC.formatRupiah(totals.total)}</span></div>
                  </div>
                </div>
              `}

              <input id="pos-note" type="text" class="form-control" style="padding:8px 11px;font-size:12.5px;" placeholder="Catatan pesanan (opsional)" value="${CC.esc(posState.note)}" />

              <button type="button" class="btn btn-primary btn-lg btn-block" id="pos-pay-btn" ${!posState.cart.length || !cartStockCheck.ok ? 'disabled' : ''}>
                ${CC.icon('check', 18)} Proses Pembayaran
              </button>
            </div>
          </aside>
        </div>
      `;

      // Events
      const searchEl = document.getElementById('pos-search');
      searchEl.addEventListener('input', (e) => {
        posState.search = e.target.value;
        const pos = e.target.selectionStart;
        drawLayout();
        const ns = document.getElementById('pos-search');
        ns.focus();
        ns.setSelectionRange(pos, pos);
      });

      container.querySelectorAll('[data-cat]').forEach(btn => {
        btn.addEventListener('click', () => { posState.categoryId = btn.dataset.cat; drawLayout(); });
      });

      container.querySelectorAll('[data-add]').forEach(card => {
        card.addEventListener('click', () => {
          const prod = products.find(p => p.id === card.dataset.add);
          if (!prod) return;
          if (!prod.available) { CC.toast(`"${prod.name}" sedang tidak tersedia.`, 'warning'); return; }
          const existing = posState.cart.find(ci => ci.productId === prod.id);
          const nextCart = existing
            ? posState.cart.map(ci => ci.productId === prod.id ? { ...ci, qty: ci.qty + 1 } : ci)
            : [...posState.cart, { productId: prod.id, name: prod.name, price: prod.price, image: prod.image, qty: 1 }];
          const check = CC.DB.evaluateCartStock(nextCart, recipes, ingredients);
          if (!check.ok) {
            const detail = check.shortages.map(s => `${s.name} (sisa ${CC.formatStockQty(s.available, s.unit)})`).join(', ');
            CC.toast(`Stok bahan baku tidak mencukupi untuk menambah "${prod.name}": ${detail}`, 'warning', 4500);
            return;
          }
          posState.cart = nextCart;
          drawLayout();
        });
      });

      container.querySelectorAll('[data-inc]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.inc;
          const nextCart = posState.cart.map(ci => ci.productId === id ? { ...ci, qty: ci.qty + 1 } : ci);
          const check = CC.DB.evaluateCartStock(nextCart, recipes, ingredients);
          if (!check.ok) {
            CC.toast('Stok bahan baku tidak mencukupi untuk menambah jumlah.', 'warning');
            return;
          }
          posState.cart = nextCart;
          drawLayout();
        });
      });

      container.querySelectorAll('[data-dec]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.dec;
          const it = posState.cart.find(ci => ci.productId === id);
          if (!it) return;
          if (it.qty <= 1) posState.cart = posState.cart.filter(ci => ci.productId !== id);
          else posState.cart = posState.cart.map(ci => ci.productId === id ? { ...ci, qty: ci.qty - 1 } : ci);
          drawLayout();
        });
      });

      container.querySelectorAll('[data-qty]').forEach(inp => {
        inp.addEventListener('change', () => {
          const id = inp.dataset.qty;
          const val = Math.max(1, parseInt(inp.value, 10) || 1);
          posState.cart = posState.cart.map(ci => ci.productId === id ? { ...ci, qty: val } : ci);
          drawLayout();
        });
      });

      container.querySelectorAll('[data-rm]').forEach(btn => {
        btn.addEventListener('click', () => {
          posState.cart = posState.cart.filter(ci => ci.productId !== btn.dataset.rm);
          drawLayout();
        });
      });

      const clearBtn = document.getElementById('pos-clear-cart');
      if (clearBtn) clearBtn.onclick = () => {
        posState.cart = [];
        posState.discountValue = 0;
        posState.cashPaid = 0;
        posState.note = '';
        drawLayout();
      };

      const discType = document.getElementById('pos-disc-type');
      discType.addEventListener('change', () => { posState.discountType = discType.value; drawLayout(); });

      const discVal = document.getElementById('pos-disc-val');
      discVal.addEventListener('input', () => {
        posState.discountValue = Math.max(0, Number(discVal.value) || 0);
        const t = computeTotals();
        document.getElementById('pos-total').textContent = CC.formatRupiah(t.total);
        const qt = document.getElementById('pos-qris-total');
        if (qt) qt.textContent = CC.formatRupiah(t.total);
        const cb = document.getElementById('pos-change-box');
        if (cb) {
          cb.className = 'change-display ' + (t.change < 0 ? 'short' : '');
          cb.innerHTML = `<span>${t.change < 0 ? 'Kurang Bayar' : 'Kembalian'}</span><span>${CC.formatRupiah(Math.abs(t.change))}</span>`;
        }
      });

      container.querySelectorAll('[data-pm]').forEach(btn => {
        btn.addEventListener('click', () => { posState.paymentMethod = btn.dataset.pm; drawLayout(); });
      });

      const cashInput = document.getElementById('pos-cash-input');
      if (cashInput) {
        cashInput.addEventListener('input', () => {
          posState.cashPaid = Math.max(0, Number(cashInput.value) || 0);
          const t = computeTotals();
          const cb = document.getElementById('pos-change-box');
          if (cb) {
            cb.className = 'change-display ' + (t.change < 0 ? 'short' : '');
            cb.innerHTML = `<span>${t.change < 0 ? 'Kurang Bayar' : 'Kembalian'}</span><span>${CC.formatRupiah(Math.abs(t.change))}</span>`;
          }
        });
      }

      container.querySelectorAll('[data-cash]').forEach(btn => {
        btn.addEventListener('click', () => {
          posState.cashPaid = btn.dataset.cash === 'exact' ? computeTotals().total : (Number(btn.dataset.cash) || 0);
          drawLayout();
        });
      });

      document.getElementById('pos-note').addEventListener('input', (e) => { posState.note = e.target.value; });

      document.getElementById('pos-pay-btn').addEventListener('click', async () => {
        if (!posState.cart.length) return;
        const t = computeTotals();
        if (posState.paymentMethod === 'Tunai' && t.paid < t.total) {
          CC.toast('Nominal uang pelanggan kurang dari total pembayaran.', 'danger');
          return;
        }
        const payBtn = document.getElementById('pos-pay-btn');
        payBtn.disabled = true;
        try {
          const result = await CC.DB.processSale({
            items: posState.cart.map(c => ({ productId: c.productId, qty: c.qty })),
            discountType: posState.discountType,
            discountValue: posState.discountValue,
            paymentMethod: posState.paymentMethod,
            cashPaid: posState.paymentMethod === 'QRIS' ? t.total : posState.cashPaid,
            cashier: CC.App.getCurrentUser(),
            note: posState.note
          });
          // Reset cart & refresh badges
          posState.cart = [];
          posState.discountValue = 0;
          posState.cashPaid = 0;
          posState.note = '';
          CC.toast(`Transaksi ${result.transaction.invoiceNo} berhasil disimpan & stok diperbarui!`, 'success');
          await CC.App.refreshAlerts();
          await renderPOS(container);
          openReceiptModal(result.transaction, result.items);
        } catch (err) {
          CC.toast(err.message, 'danger', 5000);
          payBtn.disabled = false;
        }
      });
    };

    drawLayout();
  }

  CC.Views = CC.Views || {};
  Object.assign(CC.Views, {
    renderLogin,
    renderDashboard,
    renderPOS,
    openReceiptModal
  });
})(window.CC);
