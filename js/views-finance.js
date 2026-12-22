/* ============================================================
   COZY COFFEE — Finance Views: Pemasukan, Pengeluaran, Laporan
   ============================================================ */
window.CC = window.CC || {};

(function (CC) {
  'use strict';

  const sum = (arr, fn) => arr.reduce((s, x) => s + (Number(fn(x)) || 0), 0);

  // ---------------- MANAJEMEN PEMASUKAN ----------------
  const incState = {
    mode: 'monthly', // all | daily | weekly | monthly | custom
    date: CC.getTodayISO(),
    month: CC.getMonthKey(CC.getTodayISO()),
    method: 'all',
    search: ''
  };

  async function renderIncomes(container) {
    const [incomes, transactions, txItems] = await Promise.all([
      CC.DB.getAll('incomes'),
      CC.DB.getAll('transactions'),
      CC.DB.getAll('transaction_items')
    ]);

    const txMap = {};
    transactions.forEach(t => { txMap[t.id] = t; });

    const draw = () => {
      const today = CC.getTodayISO();
      const week = CC.getCurrentWeekRange();
      const q = incState.search.trim().toLowerCase();

      const filtered = incomes.filter(inc => {
        if (incState.mode === 'daily' && inc.date !== today) return false;
        if (incState.mode === 'weekly' && (inc.date < week.start || inc.date > week.end)) return false;
        if (incState.mode === 'monthly' && CC.getMonthKey(inc.date) !== incState.month) return false;
        if (incState.mode === 'custom' && inc.date !== incState.date) return false;
        if (incState.method !== 'all' && inc.paymentMethod !== incState.method) return false;
        if (q) {
          const hay = `${inc.invoiceNo} ${inc.productSummary} ${inc.cashierName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }).sort((a, b) => (b.createdAt || b.date).localeCompare(a.createdAt || a.date));

      const totalAmt = sum(filtered, i => i.amount);
      const totalItems = sum(filtered, i => i.totalQty);
      const totalCash = sum(filtered.filter(i => i.paymentMethod === 'Tunai'), i => i.amount);
      const totalQris = sum(filtered.filter(i => i.paymentMethod === 'QRIS'), i => i.amount);

      const periodDesc = incState.mode === 'daily' ? `Hari Ini (${CC.formatDateID(today)})`
        : incState.mode === 'weekly' ? `Minggu Ini (${CC.formatDateID(week.start, true)} - ${CC.formatDateID(week.end, true)})`
        : incState.mode === 'monthly' ? CC.getMonthLabelID(incState.month)
        : incState.mode === 'custom' ? CC.formatDateID(incState.date)
        : 'Seluruh Riwayat';

      container.innerHTML = `
        <div class="summary-strip">
          <div class="summary-box" style="background:linear-gradient(135deg,var(--coffee-800),var(--coffee-600));color:#FFF;border-color:transparent;">
            <span style="color:rgba(255,248,238,0.82);">Total Pemasukan (${CC.esc(periodDesc)})</span>
            <strong style="color:#FFF;">${CC.formatRupiah(totalAmt)}</strong>
          </div>
          <div class="summary-box">
            <span>Jumlah Transaksi</span>
            <strong>${filtered.length}</strong>
          </div>
          <div class="summary-box">
            <span>Total Produk Terjual</span>
            <strong>${totalItems} item</strong>
          </div>
          <div class="summary-box">
            <span>Tunai / QRIS</span>
            <strong style="font-size:14.5px;">${CC.formatRupiah(totalCash)} / ${CC.formatRupiah(totalQris)}</strong>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="filter-group">
              <div class="tab-pills">
                <button type="button" class="tab-pill ${incState.mode === 'daily' ? 'active' : ''}" data-mode="daily">Harian</button>
                <button type="button" class="tab-pill ${incState.mode === 'weekly' ? 'active' : ''}" data-mode="weekly">Mingguan</button>
                <button type="button" class="tab-pill ${incState.mode === 'monthly' ? 'active' : ''}" data-mode="monthly">Bulanan</button>
                <button type="button" class="tab-pill ${incState.mode === 'custom' ? 'active' : ''}" data-mode="custom">Pilih Tanggal</button>
                <button type="button" class="tab-pill ${incState.mode === 'all' ? 'active' : ''}" data-mode="all">Semua</button>
              </div>
              ${incState.mode === 'monthly' ? `<input id="inc-month" type="month" class="form-control" style="width:165px;padding:7px 10px;" value="${incState.month}" />` : ''}
              ${incState.mode === 'custom' ? `<input id="inc-date" type="date" class="form-control" style="width:160px;padding:7px 10px;" value="${incState.date}" />` : ''}
            </div>
            <div class="filter-group">
              <select id="inc-method" class="form-control" style="width:130px;padding:7px 10px;">
                <option value="all" ${incState.method === 'all' ? 'selected' : ''}>Semua Metode</option>
                <option value="Tunai" ${incState.method === 'Tunai' ? 'selected' : ''}>Tunai</option>
                <option value="QRIS" ${incState.method === 'QRIS' ? 'selected' : ''}>QRIS</option>
              </select>
              <input id="inc-search" type="text" class="form-control" style="width:190px;padding:7px 11px;" placeholder="Cari no. / produk..." value="${CC.esc(incState.search)}" />
              <button type="button" class="btn btn-secondary btn-sm" id="inc-export-xls">${CC.icon('download', 15)} Excel</button>
            </div>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>No. Transaksi</th>
                  <th>Nama Produk</th>
                  <th class="text-center">Jumlah</th>
                  <th>Metode</th>
                  <th class="text-right">Total Pembayaran</th>
                  <th class="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length ? filtered.map(inc => `
                  <tr>
                    <td>${CC.formatDateID(inc.date, true)}</td>
                    <td><strong class="text-coffee">${CC.esc(inc.invoiceNo)}</strong></td>
                    <td style="max-width:300px;">${CC.esc(inc.productSummary)}</td>
                    <td class="text-center"><span class="badge badge-coffee">${inc.totalQty} pcs</span></td>
                    <td><span class="badge ${inc.paymentMethod === 'QRIS' ? 'badge-info' : 'badge-success'}">${CC.esc(inc.paymentMethod)}</span></td>
                    <td class="text-right fw-700 text-success">${CC.formatRupiah(inc.amount)}</td>
                    <td class="text-right">
                      <button type="button" class="btn btn-soft btn-xs" data-view-tx="${inc.transactionId}">${CC.icon('eye', 14)} Struk</button>
                    </td>
                  </tr>
                `).join('') : `<tr><td colspan="7"><div class="empty-state">${CC.icon('income', 36)}<h4>Belum Ada Pemasukan</h4><p>Tidak ada transaksi pada periode yang dipilih.</p></div></td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      `;

      container.querySelectorAll('[data-mode]').forEach(b => {
        b.onclick = () => { incState.mode = b.dataset.mode; draw(); };
      });
      const mEl = document.getElementById('inc-month');
      if (mEl) mEl.onchange = () => { if (mEl.value) { incState.month = mEl.value; draw(); } };
      const dEl = document.getElementById('inc-date');
      if (dEl) dEl.onchange = () => { if (dEl.value) { incState.date = dEl.value; draw(); } };
      document.getElementById('inc-method').onchange = (e) => { incState.method = e.target.value; draw(); };
      document.getElementById('inc-search').addEventListener('input', (e) => {
        incState.search = e.target.value;
        const pos = e.target.selectionStart;
        draw();
        const ns = document.getElementById('inc-search');
        ns.focus(); ns.setSelectionRange(pos, pos);
      });
      document.getElementById('inc-export-xls').onclick = async () => {
        const user = CC.App.getCurrentUser();
        const fn = await CC.Excel.exportSingle('incomes', {
          customRows: filtered,
          period: { mode: incState.mode === 'custom' ? 'range' : incState.mode, month: incState.month, start: incState.date, end: incState.date },
          userName: user ? user.name : 'Admin'
        });
        CC.toast(`Berhasil mengekspor ${fn}.`, 'success');
      };
      container.querySelectorAll('[data-view-tx]').forEach(btn => {
        btn.onclick = () => {
          const tx = txMap[btn.dataset.viewTx];
          if (!tx) return;
          const items = txItems.filter(it => it.transactionId === tx.id);
          CC.Views.openReceiptModal(tx, items);
        };
      });
    };

    draw();
  }

  // ---------------- MANAJEMEN PENGELUARAN ----------------
  const expState = {
    mode: 'monthly', // all | date | monthly
    month: CC.getMonthKey(CC.getTodayISO()),
    date: CC.getTodayISO(),
    category: 'all',
    search: ''
  };

  async function renderExpenses(container) {
    const expenses = await CC.DB.getAll('expenses');
    const categories = CC.Seed.EXPENSE_CATEGORIES;

    const openExpenseModal = (existing = null) => {
      const isEdit = Boolean(existing);
      CC.openModal({
        title: isEdit ? 'Edit Pengeluaran' : 'Tambah Pengeluaran Baru',
        bodyHtml: `
          <form id="exp-form">
            <div class="form-group">
              <label class="form-label">Nama / Judul Pengeluaran *</label>
              <input id="exp-title" type="text" class="form-control" placeholder="Contoh: Beli Biji Kopi Arabica 2 kg" value="${CC.esc(existing ? existing.title : '')}" required />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Kategori *</label>
                <select id="exp-cat" class="form-control" required>
                  ${categories.map(c => `<option value="${CC.esc(c)}" ${existing && existing.category === c ? 'selected' : ''}>${CC.esc(c)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Nominal (Rp) *</label>
                <input id="exp-amount" type="number" min="1" class="form-control" placeholder="0" value="${existing ? existing.amount : ''}" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Tanggal Pengeluaran *</label>
              <input id="exp-date" type="date" class="form-control" value="${existing ? existing.date : CC.getTodayISO()}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Keterangan</label>
              <textarea id="exp-note" class="form-control" placeholder="Catatan tambahan (opsional)">${CC.esc(existing ? existing.note : '')}</textarea>
            </div>
          </form>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" onclick="CC.closeModal()">Batal</button>
          <button type="button" class="btn btn-primary" id="exp-save-btn">${CC.icon('check', 16)} ${isEdit ? 'Simpan Perubahan' : 'Simpan Pengeluaran'}</button>
        `,
        onOpen: () => {
          document.getElementById('exp-save-btn').onclick = async () => {
            const title = document.getElementById('exp-title').value.trim();
            const category = document.getElementById('exp-cat').value;
            const amount = Math.round(Number(document.getElementById('exp-amount').value) || 0);
            const date = document.getElementById('exp-date').value;
            const note = document.getElementById('exp-note').value.trim();

            if (!title) { CC.toast('Nama pengeluaran wajib diisi.', 'warning'); return; }
            if (amount <= 0) { CC.toast('Nominal pengeluaran harus lebih dari Rp 0.', 'warning'); return; }
            if (!date) { CC.toast('Tanggal pengeluaran wajib dipilih.', 'warning'); return; }

            const rec = isEdit
              ? { ...existing, title, category, amount, date, note }
              : { id: CC.uid('exp'), title, category, amount, date, note, createdAt: new Date().toISOString() };

            await CC.DB.put('expenses', rec);
            CC.closeModal();
            CC.toast(isEdit ? 'Pengeluaran berhasil diperbarui.' : 'Pengeluaran baru berhasil dicatat.', 'success');
            renderExpenses(container);
          };
        }
      });
    };

    const draw = () => {
      const q = expState.search.trim().toLowerCase();
      const filtered = expenses.filter(ex => {
        if (expState.mode === 'monthly' && CC.getMonthKey(ex.date) !== expState.month) return false;
        if (expState.mode === 'date' && ex.date !== expState.date) return false;
        if (expState.category !== 'all' && ex.category !== expState.category) return false;
        if (q) {
          const hay = `${ex.title} ${ex.category} ${ex.note || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }).sort((a, b) => (b.date + (b.createdAt || '')).localeCompare(a.date + (a.createdAt || '')));

      const totalExp = sum(filtered, e => e.amount);
      const byCat = {};
      filtered.forEach(e => { byCat[e.category] = (byCat[e.category] || 0) + Number(e.amount); });
      const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];

      const periodLabel = expState.mode === 'monthly' ? CC.getMonthLabelID(expState.month)
        : expState.mode === 'date' ? CC.formatDateID(expState.date) : 'Semua Periode';

      container.innerHTML = `
        <div class="toolbar">
          <div>
            <p class="text-muted">Catat dan kelola seluruh biaya operasional Cozy Coffee secara terperinci.</p>
          </div>
          <div class="flex gap-2">
            <button type="button" class="btn btn-secondary btn-sm" id="exp-export-xls">${CC.icon('download', 15)} Ekspor Excel</button>
            <button type="button" class="btn btn-primary btn-sm" id="exp-add-btn">${CC.icon('plus', 16)} Tambah Pengeluaran</button>
          </div>
        </div>

        <div class="summary-strip">
          <div class="summary-box" style="background:#FFF6F6;border-color:rgba(184,58,58,0.22);">
            <span>Total Pengeluaran (${CC.esc(periodLabel)})</span>
            <strong class="text-danger">${CC.formatRupiah(totalExp)}</strong>
          </div>
          <div class="summary-box">
            <span>Jumlah Catatan</span>
            <strong>${filtered.length}</strong>
          </div>
          <div class="summary-box">
            <span>Kategori Terbesar</span>
            <strong style="font-size:14.5px;">${topCat ? CC.esc(topCat[0]) : '-'}</strong>
          </div>
          <div class="summary-box">
            <span>Rata-rata per Catatan</span>
            <strong>${CC.formatRupiah(filtered.length ? totalExp / filtered.length : 0)}</strong>
          </div>
        </div>

        <div class="card mb-3">
          <div class="card-header">
            <div class="filter-group">
              <div class="tab-pills">
                <button type="button" class="tab-pill ${expState.mode === 'monthly' ? 'active' : ''}" data-emode="monthly">Per Bulan</button>
                <button type="button" class="tab-pill ${expState.mode === 'date' ? 'active' : ''}" data-emode="date">Per Tanggal</button>
                <button type="button" class="tab-pill ${expState.mode === 'all' ? 'active' : ''}" data-emode="all">Semua</button>
              </div>
              ${expState.mode === 'monthly' ? `<input id="exp-month" type="month" class="form-control" style="width:165px;padding:7px 10px;" value="${expState.month}" />` : ''}
              ${expState.mode === 'date' ? `<input id="exp-filter-date" type="date" class="form-control" style="width:160px;padding:7px 10px;" value="${expState.date}" />` : ''}
            </div>
            <div class="filter-group">
              <select id="exp-cat-filter" class="form-control" style="width:190px;padding:7px 10px;">
                <option value="all">Semua Kategori</option>
                ${categories.map(c => `<option value="${CC.esc(c)}" ${expState.category === c ? 'selected' : ''}>${CC.esc(c)}</option>`).join('')}
              </select>
              <input id="exp-search" type="text" class="form-control" style="width:180px;padding:7px 11px;" placeholder="Cari pengeluaran..." value="${CC.esc(expState.search)}" />
            </div>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Nama Pengeluaran</th>
                  <th>Kategori</th>
                  <th>Keterangan</th>
                  <th class="text-right">Nominal</th>
                  <th class="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length ? filtered.map(ex => `
                  <tr>
                    <td>${CC.formatDateID(ex.date, true)}</td>
                    <td class="fw-600">${CC.esc(ex.title)}</td>
                    <td><span class="badge badge-coffee">${CC.esc(ex.category)}</span></td>
                    <td class="text-muted">${CC.esc(ex.note || '-')}</td>
                    <td class="text-right fw-700 text-danger">${CC.formatRupiah(ex.amount)}</td>
                    <td class="text-right">
                      <div class="table-actions">
                        <button type="button" class="icon-btn sm" data-edit-exp="${ex.id}" title="Edit">${CC.icon('edit', 14)}</button>
                        <button type="button" class="icon-btn sm danger" data-del-exp="${ex.id}" title="Hapus">${CC.icon('trash', 14)}</button>
                      </div>
                    </td>
                  </tr>
                `).join('') : `<tr><td colspan="6"><div class="empty-state">${CC.icon('expense', 36)}<h4>Belum Ada Pengeluaran</h4><p>Klik tombol "Tambah Pengeluaran" untuk mencatat biaya operasional.</p></div></td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        ${Object.keys(byCat).length ? `
          <div class="card">
            <div class="card-header"><div class="card-title">${CC.icon('layers', 17)} Ringkasan per Kategori</div></div>
            <div class="card-body">
              ${Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([cat, amt]) => {
                const pct = totalExp > 0 ? Math.round((amt / totalExp) * 100) : 0;
                return `
                  <div class="progress-row">
                    <div class="progress-row-head">
                      <span class="fw-600">${CC.esc(cat)}</span>
                      <span><strong class="text-danger">${CC.formatRupiah(amt)}</strong> <span class="text-muted">(${pct}%)</span></span>
                    </div>
                    <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:#B96A42;"></div></div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}
      `;

      document.getElementById('exp-add-btn').onclick = () => openExpenseModal(null);
      container.querySelectorAll('[data-emode]').forEach(b => {
        b.onclick = () => { expState.mode = b.dataset.emode; draw(); };
      });
      const em = document.getElementById('exp-month');
      if (em) em.onchange = () => { if (em.value) { expState.month = em.value; draw(); } };
      const ed = document.getElementById('exp-filter-date');
      if (ed) ed.onchange = () => { if (ed.value) { expState.date = ed.value; draw(); } };
      document.getElementById('exp-cat-filter').onchange = (e) => { expState.category = e.target.value; draw(); };
      document.getElementById('exp-search').addEventListener('input', (e) => {
        expState.search = e.target.value;
        const pos = e.target.selectionStart;
        draw();
        const ns = document.getElementById('exp-search');
        ns.focus(); ns.setSelectionRange(pos, pos);
      });
      document.getElementById('exp-export-xls').onclick = async () => {
        const user = CC.App.getCurrentUser();
        const fn = await CC.Excel.exportSingle('expenses', {
          customRows: filtered,
          period: { mode: expState.mode === 'date' ? 'range' : expState.mode, month: expState.month, start: expState.date, end: expState.date },
          userName: user ? user.name : 'Admin'
        });
        CC.toast(`Berhasil mengekspor ${fn}.`, 'success');
      };
      container.querySelectorAll('[data-edit-exp]').forEach(btn => {
        btn.onclick = () => {
          const item = expenses.find(e => e.id === btn.dataset.editExp);
          if (item) openExpenseModal(item);
        };
      });
      container.querySelectorAll('[data-del-exp]').forEach(btn => {
        btn.onclick = async () => {
          const item = expenses.find(e => e.id === btn.dataset.delExp);
          if (!item) return;
          const ok = await CC.confirmDialog({
            title: 'Hapus Pengeluaran',
            message: `Yakin ingin menghapus pengeluaran <b>${CC.esc(item.title)}</b> sebesar <b>${CC.formatRupiah(item.amount)}</b>?`,
            confirmText: 'Ya, Hapus',
            danger: true
          });
          if (ok) {
            await CC.DB.remove('expenses', item.id);
            CC.toast('Data pengeluaran dihapus.', 'success');
            renderExpenses(container);
          }
        };
      });
    };

    draw();
  }

  // ---------------- LAPORAN PENDAPATAN & KEUNTUNGAN ----------------
  const repState = (() => {
    const today = CC.getTodayISO();
    const mr = CC.getMonthRange(CC.getMonthKey(today));
    return { start: mr.start, end: today, preset: 'thisMonth' };
  })();

  async function renderReports(container) {
    const [incomes, expenses, settings] = await Promise.all([
      CC.DB.getAll('incomes'),
      CC.DB.getAll('expenses'),
      CC.DB.getSettings()
    ]);

    const today = CC.getTodayISO();
    const curMonth = CC.getMonthKey(today);

    const incToday = sum(incomes.filter(i => i.date === today), i => i.amount);
    const expToday = sum(expenses.filter(e => e.date === today), e => e.amount);
    const incMonth = sum(incomes.filter(i => CC.getMonthKey(i.date) === curMonth), i => i.amount);
    const expMonth = sum(expenses.filter(e => CC.getMonthKey(e.date) === curMonth), e => e.amount);

    const draw = () => {
      const fInc = incomes.filter(i => i.date >= repState.start && i.date <= repState.end);
      const fExp = expenses.filter(e => e.date >= repState.start && e.date <= repState.end);

      const totInc = sum(fInc, i => i.amount);
      const totExp = sum(fExp, e => e.amount);
      const netProfit = totInc - totExp;
      const margin = totInc > 0 ? ((netProfit / totInc) * 100).toFixed(1) : '0.0';

      // Determine grouping: monthly if span > 45 days, else daily
      const dDiff = Math.round((CC.parseISODate(repState.end) - CC.parseISODate(repState.start)) / 86400000);
      const groupByMonth = dDiff > 45;

      const buckets = {};
      const keyOf = (dateISO) => groupByMonth ? CC.getMonthKey(dateISO) : dateISO;
      fInc.forEach(i => {
        const k = keyOf(i.date);
        buckets[k] = buckets[k] || { key: k, income: 0, expense: 0, txCount: 0 };
        buckets[k].income += Number(i.amount);
        buckets[k].txCount += 1;
      });
      fExp.forEach(e => {
        const k = keyOf(e.date);
        buckets[k] = buckets[k] || { key: k, income: 0, expense: 0, txCount: 0 };
        buckets[k].expense += Number(e.amount);
      });
      const rows = Object.values(buckets).sort((a, b) => a.key.localeCompare(b.key));
      const chartLabels = rows.map(r => groupByMonth ? CC.getMonthLabelID(r.key, true).split(' ')[0] : `${CC.parseISODate(r.key).getDate()}/${CC.parseISODate(r.key).getMonth() + 1}`);

      // Expense Category Breakdown for Donut
      const catTotals = {};
      fExp.forEach(e => { catTotals[e.category] = (catTotals[e.category] || 0) + Number(e.amount); });
      const palette = ['#4A2C1D', '#8B5E3C', '#C68642', '#D9A977', '#2A7B56', '#7A6B63'];
      const donutItems = Object.entries(catTotals)
        .sort((a, b) => b[1] - a[1])
        .map(([label, value], i) => ({ label, value, color: palette[i % palette.length] }));

      const periodStr = `${CC.formatDateID(repState.start)} s/d ${CC.formatDateID(repState.end)}`;

      container.innerHTML = `
        <div class="formula-banner mb-3">
          <div class="flex items-center gap-2">
            ${CC.icon('wallet', 18)}
            <span><strong>Rumus Keuangan:</strong></span>
            <code>Pendapatan Bersih = Total Pemasukan − Total Pengeluaran</code>
          </div>
          <div class="flex gap-2">
            <button type="button" class="btn btn-secondary btn-sm" id="rep-export-xls">${CC.icon('download', 15)} Ekspor Excel</button>
            <button type="button" class="btn btn-primary btn-sm" id="rep-print-pdf">${CC.icon('printer', 15)} Cetak / Ekspor PDF</button>
          </div>
        </div>

        <div class="two-col-grid mb-3">
          <div class="card">
            <div class="card-header"><div class="card-title">${CC.icon('calendar', 17)} Ringkasan Hari Ini (${CC.formatDateID(today, true)})</div></div>
            <div class="card-body">
              <div class="flex justify-between mb-2"><span class="text-muted">Pemasukan Harian</span><strong class="text-success">${CC.formatRupiah(incToday)}</strong></div>
              <div class="flex justify-between mb-2"><span class="text-muted">Pengeluaran Harian</span><strong class="text-danger">${CC.formatRupiah(expToday)}</strong></div>
              <div class="flex justify-between" style="border-top:1px dashed var(--border-strong);padding-top:10px;">
                <span class="fw-700">Pendapatan Bersih Harian</span>
                <strong class="${(incToday - expToday) >= 0 ? 'text-coffee' : 'text-danger'}" style="font-size:17px;">${CC.formatRupiah(incToday - expToday)}</strong>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><div class="card-title">${CC.icon('report', 17)} Ringkasan Bulan Ini (${CC.getMonthLabelID(curMonth)})</div></div>
            <div class="card-body">
              <div class="flex justify-between mb-2"><span class="text-muted">Pemasukan Bulanan</span><strong class="text-success">${CC.formatRupiah(incMonth)}</strong></div>
              <div class="flex justify-between mb-2"><span class="text-muted">Pengeluaran Bulanan</span><strong class="text-danger">${CC.formatRupiah(expMonth)}</strong></div>
              <div class="flex justify-between" style="border-top:1px dashed var(--border-strong);padding-top:10px;">
                <span class="fw-700">Pendapatan Bersih Bulanan</span>
                <strong class="${(incMonth - expMonth) >= 0 ? 'text-coffee' : 'text-danger'}" style="font-size:17px;">${CC.formatRupiah(incMonth - expMonth)}</strong>
              </div>
            </div>
          </div>
        </div>

        <div class="card mb-3">
          <div class="card-body">
            <div class="toolbar" style="margin-bottom:0;">
              <div class="tab-pills">
                <button type="button" class="tab-pill ${repState.preset === 'today' ? 'active' : ''}" data-preset="today">Hari Ini</button>
                <button type="button" class="tab-pill ${repState.preset === 'week' ? 'active' : ''}" data-preset="week">7 Hari</button>
                <button type="button" class="tab-pill ${repState.preset === 'thisMonth' ? 'active' : ''}" data-preset="thisMonth">Bulan Ini</button>
                <button type="button" class="tab-pill ${repState.preset === 'lastMonth' ? 'active' : ''}" data-preset="lastMonth">Bulan Lalu</button>
                <button type="button" class="tab-pill ${repState.preset === '6months' ? 'active' : ''}" data-preset="6months">6 Bulan</button>
              </div>
              <div class="filter-group">
                <label class="text-muted" style="font-size:12px;">Periode:</label>
                <input id="rep-start" type="date" class="form-control" style="width:150px;padding:7px 10px;" value="${repState.start}" />
                <span class="text-muted">s/d</span>
                <input id="rep-end" type="date" class="form-control" style="width:150px;padding:7px 10px;" value="${repState.end}" />
              </div>
            </div>
          </div>
        </div>

        <div class="kpi-grid mb-3">
          <div class="kpi-card">
            <div class="kpi-label">Total Pemasukan Periode</div>
            <div class="kpi-value text-success">${CC.formatRupiah(totInc)}</div>
            <div class="kpi-meta">${fInc.length} transaksi penjualan</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Total Pengeluaran Periode</div>
            <div class="kpi-value text-danger">${CC.formatRupiah(totExp)}</div>
            <div class="kpi-meta">${fExp.length} catatan pengeluaran</div>
          </div>
          <div class="kpi-card hero">
            <div class="kpi-label">Keuntungan Bersih</div>
            <div class="kpi-value">${CC.formatRupiah(netProfit)}</div>
            <div class="kpi-meta">${netProfit >= 0 ? 'Status: Laba' : 'Status: Rugi'}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Margin Keuntungan</div>
            <div class="kpi-value">${margin.replace('.', ',')}%</div>
            <div class="kpi-meta">Dari total pemasukan</div>
          </div>
        </div>

        <div class="dash-charts-grid mb-3">
          <div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">${CC.icon('report', 17)} Perbandingan Pemasukan & Pengeluaran</div>
                <div class="card-subtitle">${CC.esc(periodStr)} (${groupByMonth ? 'Rekap Bulanan' : 'Rekap Harian'})</div>
              </div>
            </div>
            <div class="card-body">
              <div class="chart-legend mb-2">
                <span class="legend-item"><span class="legend-dot" style="background:#2A7B56"></span> Pemasukan</span>
                <span class="legend-item"><span class="legend-dot" style="background:#C9614B"></span> Pengeluaran</span>
              </div>
              <div class="chart-wrap tall"><canvas id="rep-bar-chart"></canvas></div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div class="card-title">${CC.icon('expense', 17)} Komposisi Pengeluaran</div>
            </div>
            <div class="card-body">
              <div style="height:200px;"><canvas id="rep-donut-chart"></canvas></div>
              <div class="mt-2">
                ${donutItems.length ? donutItems.map(it => {
                  const pct = totExp > 0 ? Math.round((it.value / totExp) * 100) : 0;
                  return `
                    <div class="flex justify-between items-center" style="font-size:12.5px;padding:5px 0;border-bottom:1px solid var(--border);">
                      <span class="flex items-center gap-1"><span class="legend-dot" style="background:${it.color};border-radius:50%;"></span>${CC.esc(it.label)}</span>
                      <span><strong>${CC.formatRupiah(it.value)}</strong> <span class="text-muted">(${pct}%)</span></span>
                    </div>
                  `;
                }).join('') : `<p class="text-center text-muted" style="font-size:13px;">Tidak ada pengeluaran pada periode ini.</p>`}
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">${CC.icon('layers', 17)} Tabel Laporan Keuntungan (${groupByMonth ? 'Per Bulan' : 'Per Tanggal'})</div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>${groupByMonth ? 'Bulan' : 'Tanggal'}</th>
                  <th class="text-center">Transaksi</th>
                  <th class="text-right">Total Pemasukan</th>
                  <th class="text-right">Total Pengeluaran</th>
                  <th class="text-right">Pendapatan Bersih</th>
                  <th class="text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                ${rows.length ? rows.map(r => {
                  const net = r.income - r.expense;
                  return `
                    <tr>
                      <td class="fw-600">${groupByMonth ? CC.getMonthLabelID(r.key) : CC.formatDateID(r.key)}</td>
                      <td class="text-center">${r.txCount}</td>
                      <td class="text-right text-success fw-600">${CC.formatRupiah(r.income)}</td>
                      <td class="text-right text-danger fw-600">${CC.formatRupiah(r.expense)}</td>
                      <td class="text-right fw-700 ${net >= 0 ? 'text-coffee' : 'text-danger'}">${CC.formatRupiah(net)}</td>
                      <td class="text-center"><span class="badge ${net >= 0 ? 'badge-success' : 'badge-danger'}">${net >= 0 ? 'Laba' : 'Rugi'}</span></td>
                    </tr>
                  `;
                }).join('') : `<tr><td colspan="6"><div class="empty-state"><h4>Tidak Ada Data</h4><p>Pilih rentang tanggal lain untuk melihat laporan.</p></div></td></tr>`}
              </tbody>
              ${rows.length ? `
                <tfoot>
                  <tr style="background:var(--cream-100);font-weight:800;">
                    <td style="padding:13px 16px;">TOTAL PERIODE</td>
                    <td class="text-center" style="padding:13px 16px;">${fInc.length}</td>
                    <td class="text-right text-success" style="padding:13px 16px;">${CC.formatRupiah(totInc)}</td>
                    <td class="text-right text-danger" style="padding:13px 16px;">${CC.formatRupiah(totExp)}</td>
                    <td class="text-right text-coffee" style="padding:13px 16px;">${CC.formatRupiah(netProfit)}</td>
                    <td class="text-center" style="padding:13px 16px;">${margin.replace('.', ',')}%</td>
                  </tr>
                </tfoot>
              ` : ''}
            </table>
          </div>
        </div>
      `;

      // Bind preset buttons
      container.querySelectorAll('[data-preset]').forEach(btn => {
        btn.onclick = () => {
          const p = btn.dataset.preset;
          repState.preset = p;
          if (p === 'today') { repState.start = today; repState.end = today; }
          else if (p === 'week') { repState.start = CC.shiftDateISO(today, -6); repState.end = today; }
          else if (p === 'thisMonth') { const mr = CC.getMonthRange(curMonth); repState.start = mr.start; repState.end = today; }
          else if (p === 'lastMonth') { const mr = CC.getMonthRange(CC.shiftMonthKey(curMonth, -1)); repState.start = mr.start; repState.end = mr.end; }
          else if (p === '6months') { const mr = CC.getMonthRange(CC.shiftMonthKey(curMonth, -5)); repState.start = mr.start; repState.end = today; }
          draw();
        };
      });

      document.getElementById('rep-start').onchange = (e) => {
        if (e.target.value) {
          repState.start = e.target.value;
          if (repState.start > repState.end) repState.end = repState.start;
          repState.preset = 'custom';
          draw();
        }
      };
      document.getElementById('rep-end').onchange = (e) => {
        if (e.target.value) {
          repState.end = e.target.value;
          if (repState.end < repState.start) repState.start = repState.end;
          repState.preset = 'custom';
          draw();
        }
      };

      document.getElementById('rep-export-xls').onclick = async () => {
        const user = CC.App.getCurrentUser();
        const fn = await CC.Excel.exportFinancialWorkbook(
          { mode: 'range', start: repState.start, end: repState.end },
          user ? user.name : 'Admin'
        );
        CC.toast(`Laporan keuangan (.xlsx) diekspor ke ${fn}.`, 'success');
      };

      document.getElementById('rep-print-pdf').onclick = () => {
        const printArea = document.getElementById('print-area');
        printArea.innerHTML = `
          <div class="print-report">
            <div class="print-report-header">
              <div>
                <h1>${CC.esc(settings.storeName.toUpperCase())}</h1>
                <div style="font-size:12px;color:#555;">${CC.esc(settings.address)} • Telp: ${CC.esc(settings.phone)}</div>
              </div>
              <div style="text-align:right;font-size:12px;">
                <strong>LAPORAN PENDAPATAN & KEUNTUNGAN</strong><br/>
                Periode: ${CC.esc(periodStr)}<br/>
                Dicetak: ${CC.formatDateID(today)}
              </div>
            </div>
            <div class="print-kpi-grid">
              <div class="print-kpi"><span>Total Pemasukan</span><strong>${CC.formatRupiah(totInc)}</strong></div>
              <div class="print-kpi"><span>Total Pengeluaran</span><strong>${CC.formatRupiah(totExp)}</strong></div>
              <div class="print-kpi"><span>Pendapatan Bersih</span><strong>${CC.formatRupiah(netProfit)}</strong></div>
              <div class="print-kpi"><span>Margin Keuntungan</span><strong>${margin.replace('.', ',')}%</strong></div>
            </div>
            <p style="font-size:11.5px;margin-bottom:12px;"><strong>Rumus:</strong> Pendapatan Bersih = Total Pemasukan − Total Pengeluaran</p>
            <table class="print-table">
              <thead><tr><th>${groupByMonth ? 'Bulan' : 'Tanggal'}</th><th>Transaksi</th><th>Pemasukan</th><th>Pengeluaran</th><th>Pendapatan Bersih</th><th>Status</th></tr></thead>
              <tbody>
                ${rows.map(r => {
                  const net = r.income - r.expense;
                  return `<tr><td>${groupByMonth ? CC.getMonthLabelID(r.key) : CC.formatDateID(r.key)}</td><td>${r.txCount}</td><td>${CC.formatRupiah(r.income)}</td><td>${CC.formatRupiah(r.expense)}</td><td>${CC.formatRupiah(net)}</td><td>${net >= 0 ? 'Laba' : 'Rugi'}</td></tr>`;
                }).join('')}
              </tbody>
            </table>
            <h4 style="margin:14px 0 6px;font-size:13px;">Rincian Pengeluaran per Kategori</h4>
            <table class="print-table">
              <thead><tr><th>Kategori</th><th>Total Nominal</th><th>Persentase</th></tr></thead>
              <tbody>
                ${donutItems.length ? donutItems.map(it => `<tr><td>${CC.esc(it.label)}</td><td>${CC.formatRupiah(it.value)}</td><td>${totExp > 0 ? Math.round((it.value / totExp) * 100) : 0}%</td></tr>`).join('') : '<tr><td colspan="3">Tidak ada pengeluaran</td></tr>'}
              </tbody>
            </table>
            <div style="margin-top:34px;text-align:right;font-size:12px;">
              <div>${CC.formatDateID(today)}</div>
              <div style="margin-top:46px;font-weight:bold;">( ________________________ )</div>
              <div>Pemilik / Administrator</div>
            </div>
          </div>
        `;
        window.print();
      };

      requestAnimationFrame(() => {
        CC.Charts.renderGroupedBar('rep-bar-chart', {
          labels: chartLabels,
          series: [
            { label: 'Pemasukan', data: rows.map(r => r.income), color: '#2A7B56' },
            { label: 'Pengeluaran', data: rows.map(r => r.expense), color: '#C9614B' }
          ]
        });
        CC.Charts.renderDonut('rep-donut-chart', { items: donutItems });
      });
    };

    draw();
  }

  CC.Views = CC.Views || {};
  Object.assign(CC.Views, {
    renderIncomes,
    renderExpenses,
    renderReports
  });
})(window.CC);
