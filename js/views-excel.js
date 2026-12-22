/* ============================================================
   COZY COFFEE — Dedicated "Integrasi Excel" View (Admin Only)
   ============================================================ */
window.CC = window.CC || {};

(function (CC) {
  'use strict';

  const exState = {
    mode: 'all', // all | daily | weekly | monthly | range
    month: CC.getMonthKey(CC.getTodayISO()),
    start: CC.getMonthRange(CC.getMonthKey(CC.getTodayISO())).start,
    end: CC.getTodayISO()
  };

  function getPeriodObj() {
    return { mode: exState.mode, month: exState.month, start: exState.start, end: exState.end };
  }

  function openImportWizard(parsed, fileName, onDone) {
    const typeOptions = [
      { value: 'products', label: 'Data Produk & Harga (Tambah/Update)', hint: 'Sheet: Data Produk' },
      { value: 'prices', label: 'Update Harga Produk Cepat', hint: 'Sheet: Update Harga Produk' },
      { value: 'ingredients', label: 'Data Bahan Baku (Tambah/Update)', hint: 'Sheet: Data Bahan Baku' },
      { value: 'stock_update', label: 'Update Jumlah Stok (+ Riwayat)', hint: 'Sheet: Update Stok' },
      { value: 'expenses', label: 'Data Pengeluaran (Skip Duplikat)', hint: 'Sheet: Data Pengeluaran' },
      { value: 'categories', label: 'Data Kategori Produk', hint: 'Sheet: Data Kategori' }
    ];

    // Auto-detect matching sheet name & target type
    const detectPair = () => {
      const names = parsed.sheetNames;
      const rules = [
        ['update harga', 'prices'],
        ['update stok', 'stock_update'],
        ['bahan baku', 'ingredients'],
        ['pengeluaran', 'expenses'],
        ['kategori', 'categories'],
        ['produk', 'products']
      ];
      for (const n of names) {
        const low = n.toLowerCase();
        for (const [kw, t] of rules) {
          if (low.includes(kw)) return { sheet: n, type: t };
        }
      }
      return { sheet: names[0] || '', type: 'products' };
    };

    const def = detectPair();
    let currentPlan = null;

    CC.openModal({
      title: `Import Excel: ${fileName}`,
      size: 'lg',
      bodyHtml: `
        <div class="form-row mb-2">
          <div class="form-group">
            <label class="form-label">Pilih Worksheet dari File</label>
            <select id="imp-sheet" class="form-control">
              ${parsed.sheetNames.map(n => `<option value="${CC.esc(n)}" ${n === def.sheet ? 'selected' : ''}>${CC.esc(n)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Jenis Data Target</label>
            <select id="imp-type" class="form-control">
              ${typeOptions.map(o => `<option value="${o.value}" ${o.value === def.type ? 'selected' : ''}>${CC.esc(o.label)}</option>`).join('')}
            </select>
          </div>
        </div>
        <button type="button" class="btn btn-secondary btn-sm mb-3" id="imp-validate-btn">${CC.icon('search', 15)} Validasi & Pratinjau Data</button>
        <div id="imp-preview-area">
          <div class="text-muted" style="font-size:13px;padding:16px;background:var(--cream-50);border-radius:12px;border:1px dashed var(--border-strong);">
            Klik <b>Validasi & Pratinjau Data</b> untuk memeriksa format kolom, duplikat, dan kesalahan input sebelum memasukkan data ke database Cozy Coffee.
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="CC.closeModal()">Batal</button>
        <button type="button" class="btn btn-primary" id="imp-confirm-btn" disabled>${CC.icon('check', 16)} Konfirmasi & Import</button>
      `,
      onOpen: (root) => {
        const previewEl = root.querySelector('#imp-preview-area');
        const confirmBtn = root.querySelector('#imp-confirm-btn');

        const runValidation = async () => {
          const sheet = root.querySelector('#imp-sheet').value;
          const type = root.querySelector('#imp-type').value;
          confirmBtn.disabled = true;
          try {
            currentPlan = await CC.Excel.buildImportPlan(parsed, type, sheet);
            const totalApply = currentPlan.toCreate.length + currentPlan.toUpdate.length;
            previewEl.innerHTML = `
              <div class="summary-strip" style="margin-bottom:12px;">
                <div class="summary-box" style="background:var(--success-bg);padding:10px 12px;"><span>Data Baru</span><strong class="text-success">${currentPlan.toCreate.length}</strong></div>
                <div class="summary-box" style="background:var(--info-bg);padding:10px 12px;"><span>Akan Diperbarui</span><strong style="color:var(--info);">${currentPlan.toUpdate.length}</strong></div>
                <div class="summary-box" style="background:var(--warning-bg);padding:10px 12px;"><span>Dilewati / Duplikat</span><strong class="text-warning">${currentPlan.skipped.length}</strong></div>
                <div class="summary-box" style="background:var(--danger-bg);padding:10px 12px;"><span>Error Format</span><strong class="text-danger">${currentPlan.errors.length}</strong></div>
              </div>
              ${currentPlan.errors.length ? `
                <div class="stock-warning-banner mb-2">
                  <strong>Kesalahan Ditemukan (baris ini tidak akan diimpor):</strong><br/>
                  ${currentPlan.errors.slice(0, 8).map(e => `• ${CC.esc(e)}`).join('<br/>')}
                  ${currentPlan.errors.length > 8 ? `<br/>...dan ${currentPlan.errors.length - 8} lainnya.` : ''}
                </div>
              ` : ''}
              ${currentPlan.skipped.length ? `
                <div style="background:var(--warning-bg);border:1px solid rgba(183,110,21,0.22);color:var(--warning);border-radius:10px;padding:9px 12px;font-size:12px;" class="mb-2">
                  <strong>Dilewati (${currentPlan.skipped.length}):</strong><br/>
                  ${currentPlan.skipped.slice(0, 6).map(s => `• ${CC.esc(s)}`).join('<br/>')}
                </div>
              ` : ''}
              <p class="form-hint">${totalApply > 0
                ? `Siap memproses <b>${totalApply} baris valid</b>. Data transaksi lama di Cozy Coffee <b>tidak akan dihapus</b>.`
                : 'Tidak ada baris valid baru atau pembaruan untuk dimasukkan.'}</p>
            `;
            confirmBtn.disabled = totalApply === 0;
          } catch (err) {
            currentPlan = null;
            previewEl.innerHTML = `<div class="stock-warning-banner">${CC.esc(err.message)}</div>`;
          }
        };

        root.querySelector('#imp-validate-btn').onclick = runValidation;
        root.querySelector('#imp-sheet').onchange = () => { confirmBtn.disabled = true; };
        root.querySelector('#imp-type').onchange = () => { confirmBtn.disabled = true; };

        // Run initial validation automatically
        runValidation();

        confirmBtn.onclick = async () => {
          if (!currentPlan) return;
          const ok = await CC.confirmDialog({
            title: 'Konfirmasi Import Excel',
            message: `Terapkan <b>${currentPlan.toCreate.length} data baru</b> dan <b>${currentPlan.toUpdate.length} pembaruan</b> dari <b>${CC.esc(fileName)}</b> ke database Cozy Coffee?`,
            confirmText: 'Ya, Import Sekarang'
          });
          if (!ok) return;
          confirmBtn.disabled = true;
          try {
            const user = CC.App.getCurrentUser();
            const cnt = await CC.Excel.applyImportPlan(currentPlan, fileName, user.name);
            CC.closeModal();
            CC.toast(`Import berhasil! ${cnt} data telah disinkronkan ke database.`, 'success');
            if (onDone) onDone();
          } catch (err) {
            CC.toast('Import gagal: ' + err.message, 'danger');
            confirmBtn.disabled = false;
          }
        };
      }
    });
  }

  async function renderExcelHub(container) {
    const [settings, logs] = await Promise.all([
      CC.DB.getSettings(),
      CC.DB.getAll('sync_logs')
    ]);
    const user = CC.App.getCurrentUser();
    const sortedLogs = logs.slice().sort((a, b) => (b.createdAt || b.date).localeCompare(a.createdAt || a.date));
    const exportCount = logs.filter(l => l.action === 'export').length;
    const importCount = logs.filter(l => l.action === 'import').length;

    const singleExports = [
      { key: 'sales', label: 'Data Transaksi Penjualan', desc: 'Detail item produk terjual + rumus subtotal' },
      { key: 'incomes', label: 'Data Pemasukan', desc: 'Seluruh pemasukan penjualan + total SUM' },
      { key: 'expenses', label: 'Data Pengeluaran', desc: 'Biaya operasional + ringkasan SUMIF kategori' },
      { key: 'profit_loss', label: 'Keuntungan & Kerugian', desc: 'Rekap pemasukan, pengeluaran & laba bersih' },
      { key: 'ingredients', label: 'Data Stok Bahan Baku', desc: 'Stok saat ini, minimum & rumus status IF' },
      { key: 'stock_movements', label: 'Riwayat Stok Masuk/Keluar', desc: 'Log perubahan stok manual & penjualan' },
      { key: 'products', label: 'Data Produk & Harga Jual', desc: 'Katalog menu, kategori, harga & status' },
      { key: 'categories', label: 'Data Kategori Produk', desc: 'Daftar kategori & jumlah menu' },
      { key: 'recipes', label: 'Data Resep Bahan Baku', desc: 'Pemetaan takaran bahan setiap menu' },
      { key: 'users', label: 'Data Pengguna & Kasir', desc: 'Akun aktif tanpa hash password' },
      { key: 'transactions', label: 'Data Riwayat Transaksi', desc: 'Header transaksi, kasir, diskon & pembayaran' }
    ];

    container.innerHTML = `
      <div class="formula-banner mb-3">
        <div class="flex items-center gap-2 flex-wrap">
          ${CC.icon('layers', 18)}
          <span><strong>Sinkronisasi Terakhir:</strong></span>
          <code>${settings.lastExcelSyncAt ? CC.formatDateTimeID(settings.lastExcelSyncAt) : 'Belum pernah sinkronisasi'}</code>
          ${settings.lastExcelSyncScope ? `<span class="text-muted">(${CC.esc(settings.lastExcelSyncScope)})</span>` : ''}
        </div>
        <span class="badge badge-coffee">Sumber Data Utama: Database Cozy Coffee</span>
      </div>

      <div class="summary-strip">
        <div class="summary-box"><span>Total Aktivitas Ekspor</span><strong class="text-success">${exportCount} kali</strong></div>
        <div class="summary-box"><span>Total Aktivitas Impor</span><strong style="color:var(--info);">${importCount} kali</strong></div>
        <div class="summary-box"><span>Format File</span><strong style="font-size:16px;">Microsoft Excel (.xlsx)</strong></div>
        <div class="summary-box"><span>Hak Akses Modul</span><strong style="font-size:15px;">Khusus Admin</strong></div>
      </div>

      <div class="card mb-3">
        <div class="card-header">
          <div>
            <div class="card-title">${CC.icon('calendar', 18)} Filter Periode Ekspor Data</div>
            <div class="card-subtitle">Berlaku untuk Export Semua Data, Laporan Keuangan, serta ekspor transaksi/pemasukan/pengeluaran</div>
          </div>
          <div class="filter-group">
            <div class="tab-pills">
              <button type="button" class="tab-pill ${exState.mode === 'all' ? 'active' : ''}" data-exm="all">Seluruh Periode</button>
              <button type="button" class="tab-pill ${exState.mode === 'daily' ? 'active' : ''}" data-exm="daily">Hari Ini</button>
              <button type="button" class="tab-pill ${exState.mode === 'weekly' ? 'active' : ''}" data-exm="weekly">Minggu Ini</button>
              <button type="button" class="tab-pill ${exState.mode === 'monthly' ? 'active' : ''}" data-exm="monthly">Bulan</button>
              <button type="button" class="tab-pill ${exState.mode === 'range' ? 'active' : ''}" data-exm="range">Rentang Tanggal</button>
            </div>
            ${exState.mode === 'monthly' ? `<input id="ex-month" type="month" class="form-control" style="width:165px;padding:7px 10px;" value="${exState.month}" />` : ''}
            ${exState.mode === 'range' ? `
              <input id="ex-start" type="date" class="form-control" style="width:148px;padding:7px 10px;" value="${exState.start}" />
              <span class="text-muted">s/d</span>
              <input id="ex-end" type="date" class="form-control" style="width:148px;padding:7px 10px;" value="${exState.end}" />
            ` : ''}
          </div>
        </div>
        <div class="card-body">
          <div class="kpi-grid-3" style="grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:14px;">
            <div class="summary-box" style="background:linear-gradient(135deg,var(--coffee-800),var(--coffee-600));color:#FFF;border:none;display:flex;flex-direction:column;gap:10px;">
              <div>
                <strong style="color:#FFF;font-size:15px;">Export Semua Data (.xlsx)</strong>
                <span style="color:rgba(255,248,238,0.82);font-size:12px;margin-top:4px;">12 worksheet lengkap + Dashboard Keuangan berformula (SUM, SUMIF, SUMIFS) & 3 grafik Excel.</span>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" id="ex-all-btn" style="margin-top:auto;">${CC.icon('download', 15)} Export Semua Data</button>
            </div>

            <div class="summary-box" style="display:flex;flex-direction:column;gap:10px;">
              <div>
                <strong style="font-size:15px;">Export Laporan Keuangan</strong>
                <span style="font-size:12px;margin-top:4px;">Dashboard Keuangan, Pemasukan, Pengeluaran, Laba Rugi & Penjualan + grafik.</span>
              </div>
              <button type="button" class="btn btn-primary btn-sm" id="ex-fin-btn" style="margin-top:auto;">${CC.icon('report', 15)} Export Laporan</button>
            </div>

            <div class="summary-box" style="display:flex;flex-direction:column;gap:10px;">
              <div>
                <strong style="font-size:15px;">Export Data Stok</strong>
                <span style="font-size:12px;margin-top:4px;">Stok bahan baku (status rumus IF), riwayat stok masuk/keluar & resep produk.</span>
              </div>
              <button type="button" class="btn btn-primary btn-sm" id="ex-stk-btn" style="margin-top:auto;">${CC.icon('inventory', 15)} Export Data Stok</button>
            </div>

            <div class="summary-box" style="background:var(--cream-50);border-style:dashed;display:flex;flex-direction:column;gap:10px;">
              <div>
                <strong style="font-size:15px;">Download Template Excel</strong>
                <span style="font-size:12px;margin-top:4px;">Template resmi berisi petunjuk & contoh baris untuk import produk, harga, stok & pengeluaran.</span>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" id="ex-tpl-btn" style="margin-top:auto;">${CC.icon('download', 15)} Download Template</button>
            </div>

            <div class="summary-box" style="background:var(--success-bg);border-color:rgba(42,123,86,0.28);display:flex;flex-direction:column;gap:10px;">
              <div>
                <strong class="text-success" style="font-size:15px;">Import Data dari Excel</strong>
                <span style="font-size:12px;margin-top:4px;">Unggah file .xlsx dengan validasi duplikat, pratinjau error & konfirmasi aman.</span>
              </div>
              <input id="ex-import-input" type="file" accept=".xlsx" class="hidden" />
              <button type="button" class="btn btn-success btn-sm" id="ex-imp-btn" style="margin-top:auto;">${CC.icon('upload', 15)} Import Excel (.xlsx)</button>
            </div>
          </div>
        </div>
      </div>

      <div class="card mb-3">
        <div class="card-header">
          <div>
            <div class="card-title">${CC.icon('download', 18)} Ekspor Per Tabel Database (11 Modul)</div>
            <div class="card-subtitle">Unduh masing-masing tabel dalam format .xlsx tanpa mengubah isi database utama</div>
          </div>
        </div>
        <div class="card-body">
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;">
            ${singleExports.map(item => `
              <div class="flex justify-between items-center gap-2" style="padding:11px 13px;background:var(--surface-alt);border:1px solid var(--border);border-radius:12px;">
                <div style="min-width:0;">
                  <div class="fw-700" style="font-size:13px;color:var(--coffee-800);">${CC.esc(item.label)}</div>
                  <div class="text-muted" style="font-size:11.5px;">${CC.esc(item.desc)}</div>
                </div>
                <button type="button" class="btn btn-soft btn-xs" data-ex-one="${item.key}">${CC.icon('download', 13)} XLSX</button>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${CC.icon('history', 18)} Riwayat Import & Export Excel</div>
          <span class="badge badge-coffee">${sortedLogs.length} aktivitas</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th class="text-center">Aksi</th>
                <th>Cakupan Data</th>
                <th>Nama File</th>
                <th class="text-center">Jumlah</th>
                <th class="text-center">Status</th>
                <th>Oleh</th>
              </tr>
            </thead>
            <tbody>
              ${sortedLogs.length ? sortedLogs.slice(0, 60).map(l => `
                <tr>
                  <td>${CC.formatDateTimeID(l.createdAt)}</td>
                  <td class="text-center"><span class="badge ${l.action === 'import' ? 'badge-info' : 'badge-success'}">${l.action === 'import' ? 'Import' : 'Export'}</span></td>
                  <td class="fw-600">${CC.esc(l.scope)}<div class="text-soft" style="font-size:11px;">${CC.esc(l.note || '')}</div></td>
                  <td><code style="font-size:11.5px;">${CC.esc(l.fileName)}</code></td>
                  <td class="text-center">${l.recordCount} baris</td>
                  <td class="text-center"><span class="badge ${l.status === 'Berhasil' ? 'badge-success' : 'badge-warning'}">${CC.esc(l.status)}</span></td>
                  <td>${CC.esc(l.userName || '-')}</td>
                </tr>
              `).join('') : `<tr><td colspan="7"><div class="empty-state">${CC.icon('layers', 34)}<h4>Belum Ada Riwayat Sinkronisasi</h4><p>Lakukan export atau import Excel untuk mulai mencatat riwayat.</p></div></td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Events
    container.querySelectorAll('[data-exm]').forEach(b => {
      b.onclick = () => { exState.mode = b.dataset.exm; renderExcelHub(container); };
    });
    const mEl = document.getElementById('ex-month');
    if (mEl) mEl.onchange = () => { if (mEl.value) exState.month = mEl.value; };
    const sEl = document.getElementById('ex-start');
    if (sEl) sEl.onchange = () => {
      if (sEl.value) {
        exState.start = sEl.value;
        if (exState.start > exState.end) exState.end = exState.start;
      }
    };
    const eEl = document.getElementById('ex-end');
    if (eEl) eEl.onchange = () => {
      if (eEl.value) {
        exState.end = eEl.value;
        if (exState.end < exState.start) exState.start = exState.end;
      }
    };

    document.getElementById('ex-all-btn').onclick = async () => {
      const fn = await CC.Excel.exportFullWorkbook(getPeriodObj(), user.name);
      CC.toast(`Berhasil mengekspor ${fn} (12 worksheet + grafik).`, 'success');
      renderExcelHub(container);
    };
    document.getElementById('ex-fin-btn').onclick = async () => {
      const fn = await CC.Excel.exportFinancialWorkbook(getPeriodObj(), user.name);
      CC.toast(`Laporan keuangan diekspor ke ${fn}.`, 'success');
      renderExcelHub(container);
    };
    document.getElementById('ex-stk-btn').onclick = async () => {
      const fn = await CC.Excel.exportInventoryWorkbook(user.name);
      CC.toast(`Data stok diekspor ke ${fn}.`, 'success');
      renderExcelHub(container);
    };
    document.getElementById('ex-tpl-btn').onclick = async () => {
      const fn = await CC.Excel.downloadImportTemplate();
      CC.toast(`Template ${fn} berhasil diunduh.`, 'success');
    };

    const fileInput = document.getElementById('ex-import-input');
    document.getElementById('ex-imp-btn').onclick = () => fileInput.click();
    fileInput.onchange = async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const parsed = await CC.Excel.parseXlsxFile(file);
        openImportWizard(parsed, file.name, () => renderExcelHub(container));
      } catch (err) {
        CC.toast('Gagal membaca file Excel: ' + err.message, 'danger', 5000);
      }
    };

    container.querySelectorAll('[data-ex-one]').forEach(btn => {
      btn.onclick = async () => {
        try {
          const fn = await CC.Excel.exportSingle(btn.dataset.exOne, { period: getPeriodObj(), userName: user.name });
          CC.toast(`Berhasil mengekspor ${fn}.`, 'success');
          renderExcelHub(container);
        } catch (err) {
          CC.toast('Gagal ekspor: ' + err.message, 'danger');
        }
      };
    });
  }

  CC.Views = CC.Views || {};
  CC.Views.renderExcelHub = renderExcelHub;
})(window.CC);
