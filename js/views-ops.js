/* ============================================================
   COZY COFFEE — Operations Views: Stok Bahan Baku, Menu & Produk,
   Riwayat Transaksi, Manajemen Akun & Pengaturan
   ============================================================ */
window.CC = window.CC || {};

(function (CC) {
  'use strict';

  // ---------------- MANAJEMEN STOK BAHAN BAKU ----------------
  const invState = {
    tab: 'stock', // stock | history
    statusFilter: 'all', // all | low | empty | ok
    search: '',
    movType: 'all',
    movIng: 'all'
  };

  async function renderInventory(container) {
    const [ingredients, movements, recipes, products] = await Promise.all([
      CC.DB.getAll('ingredients'),
      CC.DB.getAll('stock_movements'),
      CC.DB.getAll('recipes'),
      CC.DB.getAll('products')
    ]);

    const user = CC.App.getCurrentUser();
    const units = ['gram', 'kilogram', 'liter', 'ml', 'pcs'];

    const openIngredientModal = (existing = null) => {
      const isEdit = Boolean(existing);
      CC.openModal({
        title: isEdit ? 'Edit Bahan Baku' : 'Tambah Bahan Baku Baru',
        bodyHtml: `
          <div class="form-group">
            <label class="form-label">Nama Bahan Baku *</label>
            <input id="ing-name" type="text" class="form-control" placeholder="Contoh: Biji Kopi Arabica" value="${CC.esc(existing ? existing.name : '')}" />
          </div>
          <div class="form-row-3">
            <div class="form-group">
              <label class="form-label">${isEdit ? 'Jumlah Stok Saat Ini *' : 'Stok Awal *'}</label>
              <input id="ing-stock" type="number" step="any" min="0" class="form-control" value="${existing ? existing.stock : 0}" />
            </div>
            <div class="form-group">
              <label class="form-label">Satuan *</label>
              <select id="ing-unit" class="form-control">
                ${units.map(u => `<option value="${u}" ${existing && existing.unit === u ? 'selected' : ''}>${u}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Stok Minimum *</label>
              <input id="ing-min" type="number" step="any" min="0" class="form-control" value="${existing ? existing.minStock : 100}" />
            </div>
          </div>
          <p class="form-hint">Sistem otomatis memberi notifikasi <b>Hampir Habis</b> saat stok ≤ stok minimum, dan <b>Habis</b> saat stok = 0.</p>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" onclick="CC.closeModal()">Batal</button>
          <button type="button" class="btn btn-primary" id="ing-save-btn">${CC.icon('check', 16)} Simpan</button>
        `,
        onOpen: () => {
          document.getElementById('ing-save-btn').onclick = async () => {
            const name = document.getElementById('ing-name').value.trim();
            const stock = Number(document.getElementById('ing-stock').value);
            const unit = document.getElementById('ing-unit').value;
            const minStock = Number(document.getElementById('ing-min').value);

            if (!name) { CC.toast('Nama bahan baku wajib diisi.', 'warning'); return; }
            if (!isFinite(stock) || stock < 0) { CC.toast('Jumlah stok tidak boleh negatif.', 'warning'); return; }
            if (!isFinite(minStock) || minStock < 0) { CC.toast('Stok minimum tidak boleh negatif.', 'warning'); return; }

            const nowISO = new Date().toISOString();
            if (isEdit) {
              const before = Number(existing.stock) || 0;
              await CC.DB.put('ingredients', { ...existing, name, stock, unit, minStock, updatedAt: nowISO });
              if (before !== stock) {
                await CC.DB.add('stock_movements', {
                  id: CC.uid('mov'),
                  ingredientId: existing.id,
                  ingredientName: name,
                  type: stock >= before ? 'masuk' : 'keluar',
                  source: 'manual',
                  qty: Math.abs(Number((stock - before).toFixed(3))),
                  unit,
                  stockBefore: before,
                  stockAfter: stock,
                  date: CC.getTodayISO(),
                  createdAt: nowISO,
                  referenceNo: 'EDIT-STOK',
                  userName: user.name,
                  note: 'Penyesuaian jumlah stok langsung oleh admin'
                });
              }
            } else {
              const id = CC.uid('ing');
              await CC.DB.add('ingredients', { id, name, stock, unit, minStock, updatedAt: nowISO });
              if (stock > 0) {
                await CC.DB.add('stock_movements', {
                  id: CC.uid('mov'),
                  ingredientId: id,
                  ingredientName: name,
                  type: 'masuk',
                  source: 'manual',
                  qty: stock,
                  unit,
                  stockBefore: 0,
                  stockAfter: stock,
                  date: CC.getTodayISO(),
                  createdAt: nowISO,
                  referenceNo: 'AWAL',
                  userName: user.name,
                  note: 'Stok awal bahan baku baru'
                });
              }
            }
            CC.closeModal();
            await CC.App.refreshAlerts();
            CC.toast(isEdit ? 'Bahan baku diperbarui.' : 'Bahan baku baru ditambahkan.', 'success');
            renderInventory(container);
          };
        }
      });
    };

    const openAdjustModal = (ing, mode) => {
      const isIn = mode === 'masuk';
      CC.openModal({
        title: isIn ? `Restok / Tambah: ${ing.name}` : `Kurangi Stok: ${ing.name}`,
        size: 'sm',
        bodyHtml: `
          <div class="mb-2" style="background:var(--cream-50);padding:11px 14px;border-radius:11px;border:1px solid var(--border);font-size:13px;">
            Stok saat ini: <strong>${CC.formatStockQty(ing.stock, ing.unit)}</strong>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Jumlah ${isIn ? 'Masuk' : 'Keluar'} (${ing.unit}) *</label>
              <input id="adj-qty" type="number" step="any" min="0.01" class="form-control" placeholder="0" />
            </div>
            <div class="form-group">
              <label class="form-label">Tanggal *</label>
              <input id="adj-date" type="date" class="form-control" value="${CC.getTodayISO()}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Keterangan / Alasan</label>
            <input id="adj-note" type="text" class="form-control" placeholder="${isIn ? 'Mis. Pembelian supplier' : 'Mis. Bahan tumpah / kedaluwarsa'}" />
          </div>
          ${isIn ? `
            <div style="background:var(--cream-50);border:1px dashed var(--border-strong);border-radius:12px;padding:12px;">
              <label class="flex items-center gap-2" style="cursor:pointer;font-size:13px;font-weight:600;">
                <input id="adj-rec-exp" type="checkbox" />
                Catat juga ke Pengeluaran (Pembelian bahan baku)
              </label>
              <div id="adj-exp-wrap" class="form-group hidden mt-2" style="margin-bottom:0;">
                <label class="form-label">Total Harga Pembelian (Rp)</label>
                <input id="adj-exp-amt" type="number" min="0" class="form-control" placeholder="Contoh: 150000" />
              </div>
            </div>
          ` : ''}
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" onclick="CC.closeModal()">Batal</button>
          <button type="button" class="btn ${isIn ? 'btn-success' : 'btn-danger'}" id="adj-save-btn">
            ${isIn ? CC.icon('plus', 15) + ' Tambah Stok' : CC.icon('minus', 15) + ' Kurangi Stok'}
          </button>
        `,
        onOpen: () => {
          const chk = document.getElementById('adj-rec-exp');
          if (chk) chk.onchange = () => document.getElementById('adj-exp-wrap').classList.toggle('hidden', !chk.checked);
          document.getElementById('adj-save-btn').onclick = async () => {
            try {
              const qty = Number(document.getElementById('adj-qty').value);
              const date = document.getElementById('adj-date').value;
              const note = document.getElementById('adj-note').value;
              const recordExpense = chk ? chk.checked : false;
              const expenseAmount = recordExpense ? Number(document.getElementById('adj-exp-amt').value) : 0;
              await CC.DB.adjustStock({
                ingredientId: ing.id, qty, mode, userName: user.name, note, date, recordExpense, expenseAmount
              });
              CC.closeModal();
              await CC.App.refreshAlerts();
              CC.toast(`Stok ${ing.name} berhasil diperbarui.`, 'success');
              renderInventory(container);
            } catch (err) {
              CC.toast(err.message, 'danger');
            }
          };
        }
      });
    };

    const draw = () => {
      const okCount = ingredients.filter(i => CC.getStockStatus(i.stock, i.minStock).key === 'ok').length;
      const lowCount = ingredients.filter(i => CC.getStockStatus(i.stock, i.minStock).key === 'low').length;
      const emptyCount = ingredients.filter(i => CC.getStockStatus(i.stock, i.minStock).key === 'empty').length;

      const q = invState.search.trim().toLowerCase();
      const filteredIng = ingredients.filter(i => {
        const st = CC.getStockStatus(i.stock, i.minStock).key;
        if (invState.statusFilter !== 'all' && st !== invState.statusFilter) return false;
        if (q && !i.name.toLowerCase().includes(q)) return false;
        return true;
      }).sort((a, b) => a.name.localeCompare(b.name));

      const filteredMov = movements.filter(m => {
        if (invState.movType === 'masuk' && m.type !== 'masuk') return false;
        if (invState.movType === 'keluar' && m.type !== 'keluar') return false;
        if (invState.movType === 'penjualan' && m.source !== 'penjualan') return false;
        if (invState.movIng !== 'all' && m.ingredientId !== invState.movIng) return false;
        return true;
      }).sort((a, b) => (b.createdAt || b.date).localeCompare(a.createdAt || a.date));

      container.innerHTML = `
        <div class="summary-strip">
          <div class="summary-box"><span>Total Bahan Baku</span><strong>${ingredients.length}</strong></div>
          <div class="summary-box" style="background:var(--success-bg);border-color:rgba(42,123,86,0.2);"><span>Tersedia</span><strong class="text-success">${okCount}</strong></div>
          <div class="summary-box" style="background:var(--warning-bg);border-color:rgba(183,110,21,0.2);"><span>Hampir Habis</span><strong class="text-warning">${lowCount}</strong></div>
          <div class="summary-box" style="background:var(--danger-bg);border-color:rgba(184,58,58,0.2);"><span>Habis</span><strong class="text-danger">${emptyCount}</strong></div>
        </div>

        <div class="toolbar">
          <div class="tab-pills">
            <button type="button" class="tab-pill ${invState.tab === 'stock' ? 'active' : ''}" data-itab="stock">Daftar Bahan Baku</button>
            <button type="button" class="tab-pill ${invState.tab === 'history' ? 'active' : ''}" data-itab="history">Riwayat Stok Masuk & Keluar</button>
          </div>
          <div class="flex gap-2 flex-wrap">
            <button type="button" class="btn btn-secondary btn-sm" id="ing-export-btn">${CC.icon('download', 15)} Export Excel</button>
            <button type="button" class="btn btn-primary btn-sm" id="ing-add-btn">${CC.icon('plus', 16)} Tambah Bahan Baku</button>
          </div>
        </div>

        ${invState.tab === 'stock' ? `
          <div class="card">
            <div class="card-header">
              <div class="filter-group">
                <select id="ing-status-filter" class="form-control" style="width:165px;padding:7px 10px;">
                  <option value="all" ${invState.statusFilter === 'all' ? 'selected' : ''}>Semua Status</option>
                  <option value="ok" ${invState.statusFilter === 'ok' ? 'selected' : ''}>Tersedia</option>
                  <option value="low" ${invState.statusFilter === 'low' ? 'selected' : ''}>Hampir Habis</option>
                  <option value="empty" ${invState.statusFilter === 'empty' ? 'selected' : ''}>Habis</option>
                </select>
                <input id="ing-search" type="text" class="form-control" style="width:210px;padding:7px 11px;" placeholder="Cari bahan baku..." value="${CC.esc(invState.search)}" />
              </div>
              <span class="text-muted" style="font-size:12px;">Terintegrasi otomatis dengan resep transaksi POS</span>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Nama Bahan Baku</th>
                    <th class="text-right">Stok Saat Ini</th>
                    <th class="text-right">Stok Minimum</th>
                    <th class="text-center">Status</th>
                    <th class="text-center">Dipakai Menu</th>
                    <th class="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredIng.length ? filteredIng.map(ing => {
                    const st = CC.getStockStatus(ing.stock, ing.minStock);
                    const usedCount = new Set(recipes.filter(r => r.ingredientId === ing.id).map(r => r.productId)).size;
                    return `
                      <tr>
                        <td class="fw-700">${CC.esc(ing.name)}</td>
                        <td class="text-right fw-700">${CC.formatStockQty(ing.stock, ing.unit)}</td>
                        <td class="text-right text-muted">${CC.formatStockQty(ing.minStock, ing.unit)}</td>
                        <td class="text-center"><span class="badge ${st.badge}"><span class="badge-dot"></span>${st.label}</span></td>
                        <td class="text-center"><span class="badge badge-coffee">${usedCount} menu</span></td>
                        <td class="text-right">
                          <div class="table-actions">
                            <button type="button" class="btn btn-soft btn-xs" style="color:var(--success);" data-in="${ing.id}" title="Tambah stok">+ Restok</button>
                            <button type="button" class="btn btn-soft btn-xs" style="color:var(--warning);" data-out="${ing.id}" title="Kurangi stok">− Kurangi</button>
                            <button type="button" class="icon-btn sm" data-edit="${ing.id}" title="Edit">${CC.icon('edit', 14)}</button>
                            <button type="button" class="icon-btn sm danger" data-del="${ing.id}" title="Hapus">${CC.icon('trash', 14)}</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('') : `<tr><td colspan="6"><div class="empty-state"><h4>Bahan Baku Tidak Ditemukan</h4></div></td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        ` : `
          <div class="card">
            <div class="card-header">
              <div class="filter-group">
                <select id="mov-ing" class="form-control" style="width:200px;padding:7px 10px;">
                  <option value="all">Semua Bahan Baku</option>
                  ${ingredients.map(i => `<option value="${i.id}" ${invState.movIng === i.id ? 'selected' : ''}>${CC.esc(i.name)}</option>`).join('')}
                </select>
                <select id="mov-type" class="form-control" style="width:170px;padding:7px 10px;">
                  <option value="all" ${invState.movType === 'all' ? 'selected' : ''}>Semua Aktivitas</option>
                  <option value="masuk" ${invState.movType === 'masuk' ? 'selected' : ''}>Stok Masuk</option>
                  <option value="keluar" ${invState.movType === 'keluar' ? 'selected' : ''}>Stok Keluar</option>
                  <option value="penjualan" ${invState.movType === 'penjualan' ? 'selected' : ''}>Dari Penjualan POS</option>
                </select>
              </div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Waktu</th>
                    <th>Bahan Baku</th>
                    <th class="text-center">Tipe</th>
                    <th class="text-right">Perubahan</th>
                    <th class="text-right">Sebelum → Sesudah</th>
                    <th>Keterangan</th>
                    <th>Oleh</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredMov.length ? filteredMov.slice(0, 120).map(m => `
                    <tr>
                      <td>${CC.formatDateTimeID(m.createdAt || m.date)}</td>
                      <td class="fw-600">${CC.esc(m.ingredientName)}</td>
                      <td class="text-center">
                        <span class="badge ${m.type === 'masuk' ? 'badge-success' : (m.source === 'penjualan' ? 'badge-info' : 'badge-warning')}">
                          ${m.type === 'masuk' ? 'Masuk' : (m.source === 'penjualan' ? 'Penjualan' : 'Keluar')}
                        </span>
                      </td>
                      <td class="text-right fw-700 ${m.type === 'masuk' ? 'text-success' : 'text-danger'}">
                        ${m.type === 'masuk' ? '+' : '−'}${CC.formatStockQty(m.qty, m.unit)}
                      </td>
                      <td class="text-right text-muted">${m.stockBefore} → <b>${m.stockAfter}</b> ${CC.esc(m.unit)}</td>
                      <td>${CC.esc(m.note || '-')}</td>
                      <td>${CC.esc(m.userName || '-')}</td>
                    </tr>
                  `).join('') : `<tr><td colspan="7"><div class="empty-state"><h4>Belum Ada Riwayat Pergerakan Stok</h4></div></td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        `}
      `;

      document.getElementById('ing-add-btn').onclick = () => openIngredientModal(null);
      document.getElementById('ing-export-btn').onclick = async () => {
        const entity = invState.tab === 'stock' ? 'ingredients' : 'stock_movements';
        const fn = await CC.Excel.exportSingle(entity, { userName: user.name });
        CC.toast(`Berhasil mengekspor ${fn}.`, 'success');
      };
      container.querySelectorAll('[data-itab]').forEach(b => { b.onclick = () => { invState.tab = b.dataset.itab; draw(); }; });

      if (invState.tab === 'stock') {
        document.getElementById('ing-status-filter').onchange = (e) => { invState.statusFilter = e.target.value; draw(); };
        document.getElementById('ing-search').addEventListener('input', (e) => {
          invState.search = e.target.value;
          const pos = e.target.selectionStart;
          draw();
          const ns = document.getElementById('ing-search');
          ns.focus(); ns.setSelectionRange(pos, pos);
        });
        container.querySelectorAll('[data-in]').forEach(b => { b.onclick = () => openAdjustModal(ingredients.find(i => i.id === b.dataset.in), 'masuk'); });
        container.querySelectorAll('[data-out]').forEach(b => { b.onclick = () => openAdjustModal(ingredients.find(i => i.id === b.dataset.out), 'keluar'); });
        container.querySelectorAll('[data-edit]').forEach(b => { b.onclick = () => openIngredientModal(ingredients.find(i => i.id === b.dataset.edit)); });
        container.querySelectorAll('[data-del]').forEach(b => {
          b.onclick = async () => {
            const ing = ingredients.find(i => i.id === b.dataset.del);
            if (!ing) return;
            const linked = recipes.filter(r => r.ingredientId === ing.id);
            const linkedNames = [...new Set(linked.map(r => (products.find(p => p.id === r.productId) || {}).name).filter(Boolean))];
            const warn = linkedNames.length ? `<br/><span class="text-danger">Peringatan: Bahan ini dipakai oleh resep <b>${CC.esc(linkedNames.join(', '))}</b> dan akan ikut dilepas dari resep tersebut.</span>` : '';
            const ok = await CC.confirmDialog({
              title: 'Hapus Bahan Baku',
              message: `Yakin ingin menghapus <b>${CC.esc(ing.name)}</b>?${warn}`,
              confirmText: 'Ya, Hapus',
              danger: true
            });
            if (ok) {
              await CC.DB.remove('ingredients', ing.id);
              for (const r of linked) await CC.DB.remove('recipes', r.id);
              await CC.App.refreshAlerts();
              CC.toast('Bahan baku berhasil dihapus.', 'success');
              renderInventory(container);
            }
          };
        });
      } else {
        document.getElementById('mov-ing').onchange = (e) => { invState.movIng = e.target.value; draw(); };
        document.getElementById('mov-type').onchange = (e) => { invState.movType = e.target.value; draw(); };
      }
    };

    draw();
  }

  // ---------------- MANAJEMEN MENU & PRODUK ----------------
  const prdState = { categoryId: 'all', search: '' };

  async function renderProducts(container) {
    const [categories, products, ingredients, recipes] = await Promise.all([
      CC.DB.getAll('categories'),
      CC.DB.getAll('products'),
      CC.DB.getAll('ingredients'),
      CC.DB.getAll('recipes')
    ]);

    const catMap = {};
    categories.forEach(c => { catMap[c.id] = c.name; });
    const ingMap = {};
    ingredients.forEach(i => { ingMap[i.id] = i; });

    const openCategoriesModal = () => {
      CC.openModal({
        title: 'Kelola Kategori Produk',
        size: 'sm',
        bodyHtml: `
          <div class="flex gap-2 mb-3">
            <input id="new-cat-name" type="text" class="form-control" placeholder="Nama kategori baru..." />
            <button type="button" class="btn btn-primary btn-sm" id="add-cat-btn">Tambah</button>
          </div>
          <div id="cat-list-wrap" style="display:flex;flex-direction:column;gap:8px;">
            ${categories.map(c => `
              <div class="flex justify-between items-center" style="padding:9px 12px;background:var(--cream-50);border:1px solid var(--border);border-radius:10px;">
                <span class="fw-600">${CC.esc(c.name)}</span>
                <button type="button" class="icon-btn sm danger" data-del-cat="${c.id}" title="Hapus">${CC.icon('trash', 14)}</button>
              </div>
            `).join('')}
          </div>
        `,
        footerHtml: `<button type="button" class="btn btn-secondary btn-sm" id="exp-cat-btn">${CC.icon('download', 14)} Export Excel</button>`,
        onOpen: (root) => {
          root.querySelector('#exp-cat-btn').onclick = async () => {
            const fn = await CC.Excel.exportSingle('categories', { userName: CC.App.getCurrentUser().name });
            CC.toast(`Data kategori diekspor ke ${fn}.`, 'success');
          };
          root.querySelector('#add-cat-btn').onclick = async () => {
            const name = root.querySelector('#new-cat-name').value.trim();
            if (!name) return;
            await CC.DB.add('categories', { id: CC.uid('cat'), name });
            CC.toast('Kategori ditambahkan.', 'success');
            CC.closeModal();
            renderProducts(container);
          };
          root.querySelectorAll('[data-del-cat]').forEach(btn => {
            btn.onclick = async () => {
              const cid = btn.dataset.delCat;
              if (products.some(p => p.categoryId === cid)) {
                CC.toast('Kategori masih digunakan oleh produk.', 'warning');
                return;
              }
              await CC.DB.remove('categories', cid);
              CC.toast('Kategori dihapus.', 'success');
              CC.closeModal();
              renderProducts(container);
            };
          });
        }
      });
    };

    const openProductModal = (existing = null) => {
      const isEdit = Boolean(existing);
      let tempImage = existing ? existing.image : CC.makeProductArt('default');
      let tempRecipes = existing
        ? recipes.filter(r => r.productId === existing.id).map(r => ({ ingredientId: r.ingredientId, amount: r.amount, unit: r.unit }))
        : [];

      CC.openModal({
        title: isEdit ? `Edit Menu: ${existing.name}` : 'Tambah Menu Produk Baru',
        size: 'lg',
        bodyHtml: `
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Nama Produk *</label>
              <input id="pm-name" type="text" class="form-control" placeholder="Contoh: Es Kopi Susu Gula Aren" value="${CC.esc(existing ? existing.name : '')}" />
            </div>
            <div class="form-group">
              <label class="form-label">Kategori *</label>
              <select id="pm-cat" class="form-control">
                ${categories.map(c => `<option value="${c.id}" ${existing && existing.categoryId === c.id ? 'selected' : ''}>${CC.esc(c.name)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Harga Jual (Rp) *</label>
              <input id="pm-price" type="number" min="0" class="form-control" placeholder="22000" value="${existing ? existing.price : ''}" />
            </div>
            <div class="form-group">
              <label class="form-label">Status Ketersediaan</label>
              <select id="pm-avail" class="form-control">
                <option value="true" ${!existing || existing.available ? 'selected' : ''}>Tersedia</option>
                <option value="false" ${existing && !existing.available ? 'selected' : ''}>Tidak Tersedia</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Deskripsi Singkat</label>
            <input id="pm-desc" type="text" class="form-control" placeholder="Deskripsi menu (opsional)" value="${CC.esc(existing ? existing.description : '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Foto Produk</label>
            <div class="img-upload-box">
              <img id="pm-img-prev" class="img-preview" src="${tempImage}" alt="Preview" />
              <div style="flex:1;">
                <input id="pm-img-file" type="file" accept="image/*" class="form-control" style="padding:7px;" />
                <div class="form-hint">Pilih JPG/PNG/WebP. Gambar otomatis dikompresi agar hemat penyimpanan.</div>
              </div>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <div class="flex justify-between items-center mb-2">
              <label class="form-label" style="margin:0;">Resep Bahan Baku (Otomatis Memotong Stok Saat Terjual)</label>
              <button type="button" class="btn btn-soft btn-xs" id="pm-add-rcp">${CC.icon('plus', 13)} Tambah Bahan</button>
            </div>
            <div id="pm-rcp-list" class="recipe-editor-list"></div>
            <p class="form-hint">Contoh: 1 Es Kopi Susu = 18 gram Biji Kopi, 100 ml Susu Fresh Milk, 30 ml Gula Aren, 1 pcs Cup.</p>
          </div>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" onclick="CC.closeModal()">Batal</button>
          <button type="button" class="btn btn-primary" id="pm-save-btn">${CC.icon('check', 16)} Simpan Produk</button>
        `,
        onOpen: (root) => {
          const rcpWrap = root.querySelector('#pm-rcp-list');
          const renderRecipeRows = () => {
            if (!tempRecipes.length) {
              rcpWrap.innerHTML = `<div class="text-muted" style="font-size:12.5px;padding:10px;background:var(--cream-50);border-radius:10px;">Belum ada resep terhubung. Klik "+ Tambah Bahan" untuk menambahkan.</div>`;
              return;
            }
            rcpWrap.innerHTML = tempRecipes.map((r, idx) => {
              const selIng = ingMap[r.ingredientId] || ingredients[0];
              const compat = CC.getCompatibleUnits(selIng ? selIng.unit : 'pcs');
              return `
                <div class="recipe-row">
                  <select class="form-control" style="padding:7px 9px;font-size:12.5px;" data-ri-ing="${idx}">
                    ${ingredients.map(i => `<option value="${i.id}" ${i.id === r.ingredientId ? 'selected' : ''}>${CC.esc(i.name)} (${i.unit})</option>`).join('')}
                  </select>
                  <input type="number" step="any" min="0.01" class="form-control" style="padding:7px 9px;font-size:12.5px;" data-ri-amt="${idx}" value="${r.amount}" placeholder="Takaran" />
                  <select class="form-control" style="padding:7px 6px;font-size:12px;" data-ri-unit="${idx}">
                    ${compat.map(u => `<option value="${u}" ${u === r.unit ? 'selected' : ''}>${u}</option>`).join('')}
                  </select>
                  <button type="button" class="icon-btn sm danger" data-ri-del="${idx}">${CC.icon('trash', 13)}</button>
                </div>
              `;
            }).join('');

            rcpWrap.querySelectorAll('[data-ri-ing]').forEach(sel => {
              sel.onchange = () => {
                const i = Number(sel.dataset.riIng);
                tempRecipes[i].ingredientId = sel.value;
                tempRecipes[i].unit = ingMap[sel.value] ? ingMap[sel.value].unit : 'pcs';
                renderRecipeRows();
              };
            });
            rcpWrap.querySelectorAll('[data-ri-amt]').forEach(inp => {
              inp.oninput = () => { tempRecipes[Number(inp.dataset.riAmt)].amount = Number(inp.value) || 0; };
            });
            rcpWrap.querySelectorAll('[data-ri-unit]').forEach(sel => {
              sel.onchange = () => { tempRecipes[Number(sel.dataset.riUnit)].unit = sel.value; };
            });
            rcpWrap.querySelectorAll('[data-ri-del]').forEach(btn => {
              btn.onclick = () => { tempRecipes.splice(Number(btn.dataset.riDel), 1); renderRecipeRows(); };
            });
          };
          renderRecipeRows();

          root.querySelector('#pm-add-rcp').onclick = () => {
            if (!ingredients.length) { CC.toast('Tambahkan bahan baku terlebih dahulu.', 'warning'); return; }
            const defIng = ingredients[0];
            tempRecipes.push({ ingredientId: defIng.id, amount: 1, unit: defIng.unit });
            renderRecipeRows();
          };

          root.querySelector('#pm-img-file').onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            try {
              tempImage = await CC.compressImage(file);
              root.querySelector('#pm-img-prev').src = tempImage;
            } catch (err) {
              CC.toast(err.message, 'danger');
            }
          };

          root.querySelector('#pm-save-btn').onclick = async () => {
            const name = root.querySelector('#pm-name').value.trim();
            const categoryId = root.querySelector('#pm-cat').value;
            const price = Math.round(Number(root.querySelector('#pm-price').value) || 0);
            const available = root.querySelector('#pm-avail').value === 'true';
            const description = root.querySelector('#pm-desc').value.trim();

            if (!name) { CC.toast('Nama produk wajib diisi.', 'warning'); return; }
            if (price <= 0) { CC.toast('Harga produk harus lebih dari Rp 0.', 'warning'); return; }

            const id = isEdit ? existing.id : CC.uid('prd');
            const rec = {
              id, name, categoryId, price, available, description,
              image: tempImage,
              createdAt: isEdit ? existing.createdAt : new Date().toISOString()
            };
            await CC.DB.put('products', rec);
            await CC.DB.saveProductRecipes(id, tempRecipes);
            CC.closeModal();
            CC.toast(isEdit ? 'Produk & resep berhasil diperbarui.' : 'Produk baru berhasil ditambahkan.', 'success');
            renderProducts(container);
          };
        }
      });
    };

    const draw = () => {
      const q = prdState.search.trim().toLowerCase();
      const filtered = products.filter(p => {
        if (prdState.categoryId !== 'all' && p.categoryId !== prdState.categoryId) return false;
        if (q && !p.name.toLowerCase().includes(q)) return false;
        return true;
      });

      container.innerHTML = `
        <div class="toolbar">
          <div class="cat-pills">
            <button type="button" class="cat-pill ${prdState.categoryId === 'all' ? 'active' : ''}" data-pcat="all">Semua (${products.length})</button>
            ${categories.map(c => `
              <button type="button" class="cat-pill ${prdState.categoryId === c.id ? 'active' : ''}" data-pcat="${c.id}">
                ${CC.esc(c.name)} (${products.filter(p => p.categoryId === c.id).length})
              </button>
            `).join('')}
          </div>
          <div class="flex gap-2 flex-wrap">
            <input id="prd-search" type="text" class="form-control" style="width:190px;padding:7px 11px;" placeholder="Cari menu..." value="${CC.esc(prdState.search)}" />
            <button type="button" class="btn btn-secondary btn-sm" id="prd-export-btn">${CC.icon('download', 15)} Export Excel</button>
            <button type="button" class="btn btn-secondary btn-sm" id="prd-export-rcp-btn">${CC.icon('layers', 15)} Export Resep</button>
            <button type="button" class="btn btn-secondary btn-sm" id="prd-cat-btn">Kategori</button>
            <button type="button" class="btn btn-primary btn-sm" id="prd-add-btn">${CC.icon('plus', 16)} Tambah Produk</button>
          </div>
        </div>

        <div class="mgmt-prod-grid">
          ${filtered.length ? filtered.map(p => {
            const pRec = recipes.filter(r => r.productId === p.id);
            const maxSrv = CC.DB.computeMaxServings(p.id, recipes, ingMap);
            return `
              <div class="mgmt-prod-card">
                <div class="mgmt-prod-media">
                  <img src="${p.image || CC.makeProductArt('default')}" alt="${CC.esc(p.name)}" />
                  <span class="prod-cat-badge">${CC.esc(catMap[p.categoryId] || 'Umum')}</span>
                </div>
                <div class="mgmt-prod-body">
                  <div class="flex justify-between items-center gap-2">
                    <strong style="font-size:15px;color:var(--coffee-800);">${CC.esc(p.name)}</strong>
                    <span class="badge ${p.available ? 'badge-success' : 'badge-muted'}">${p.available ? 'Tersedia' : 'Nonaktif'}</span>
                  </div>
                  <div class="fw-800 text-coffee" style="font-size:16px;">${CC.formatRupiah(p.price)}</div>
                  <p class="text-muted" style="font-size:12px;">${CC.esc(p.description || 'Tidak ada deskripsi.')}</p>
                  <div class="flex justify-between items-center mt-1" style="font-size:11.5px;color:var(--text-soft);">
                    <span>${CC.icon('layers', 12)} ${pRec.length} bahan resep</span>
                    <span>${maxSrv === null ? 'Stok bebas' : `Estimasi: ${maxSrv} porsi`}</span>
                  </div>
                </div>
                <div class="mgmt-prod-footer">
                  <button type="button" class="btn btn-soft btn-xs" data-toggle="${p.id}">
                    ${p.available ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                  <div class="flex gap-1">
                    <button type="button" class="icon-btn sm" data-pedit="${p.id}" title="Edit & Resep">${CC.icon('edit', 14)}</button>
                    <button type="button" class="icon-btn sm danger" data-pdel="${p.id}" title="Hapus">${CC.icon('trash', 14)}</button>
                  </div>
                </div>
              </div>
            `;
          }).join('') : `<div class="card" style="grid-column:1/-1;"><div class="empty-state"><h4>Produk Tidak Ditemukan</h4></div></div>`}
        </div>
      `;

      container.querySelectorAll('[data-pcat]').forEach(b => { b.onclick = () => { prdState.categoryId = b.dataset.pcat; draw(); }; });
      document.getElementById('prd-search').addEventListener('input', (e) => {
        prdState.search = e.target.value;
        const pos = e.target.selectionStart;
        draw();
        const ns = document.getElementById('prd-search');
        ns.focus(); ns.setSelectionRange(pos, pos);
      });
      document.getElementById('prd-cat-btn').onclick = openCategoriesModal;
      document.getElementById('prd-add-btn').onclick = () => openProductModal(null);
      document.getElementById('prd-export-btn').onclick = async () => {
        const fn = await CC.Excel.exportSingle('products', { userName: CC.App.getCurrentUser().name });
        CC.toast(`Data produk diekspor ke ${fn}.`, 'success');
      };
      document.getElementById('prd-export-rcp-btn').onclick = async () => {
        const fn = await CC.Excel.exportSingle('recipes', { userName: CC.App.getCurrentUser().name });
        CC.toast(`Data resep diekspor ke ${fn}.`, 'success');
      };

      container.querySelectorAll('[data-toggle]').forEach(b => {
        b.onclick = async () => {
          const p = products.find(x => x.id === b.dataset.toggle);
          if (!p) return;
          await CC.DB.put('products', { ...p, available: !p.available });
          CC.toast(`Status "${p.name}" diubah menjadi ${!p.available ? 'Tersedia' : 'Tidak Tersedia'}.`, 'info');
          renderProducts(container);
        };
      });
      container.querySelectorAll('[data-pedit]').forEach(b => {
        b.onclick = () => openProductModal(products.find(x => x.id === b.dataset.pedit));
      });
      container.querySelectorAll('[data-pdel]').forEach(b => {
        b.onclick = async () => {
          const p = products.find(x => x.id === b.dataset.pdel);
          if (!p) return;
          const ok = await CC.confirmDialog({
            title: 'Hapus Produk',
            message: `Yakin ingin menghapus menu <b>${CC.esc(p.name)}</b> beserta resepnya?`,
            confirmText: 'Ya, Hapus',
            danger: true
          });
          if (ok) {
            await CC.DB.remove('products', p.id);
            await CC.DB.saveProductRecipes(p.id, []);
            CC.toast('Produk berhasil dihapus.', 'success');
            renderProducts(container);
          }
        };
      });
    };

    draw();
  }

  // ---------------- RIWAYAT TRANSAKSI ----------------
  const txState = { search: '', date: '', method: 'all', cashier: 'all' };

  async function renderTransactions(container) {
    const [transactions, txItems] = await Promise.all([
      CC.DB.getAll('transactions'),
      CC.DB.getAll('transaction_items')
    ]);
    const user = CC.App.getCurrentUser();
    const isAdmin = user.role === 'admin';
    const cashierNames = [...new Set(transactions.map(t => t.cashierName).filter(Boolean))].sort();

    const draw = () => {
      const q = txState.search.trim().toLowerCase();
      const filtered = transactions.filter(t => {
        if (!isAdmin && t.cashierId !== user.id) return false; // Kasir hanya melihat transaksinya sendiri
        if (txState.date && t.date !== txState.date) return false;
        if (txState.method !== 'all' && t.paymentMethod !== txState.method) return false;
        if (txState.cashier !== 'all' && t.cashierName !== txState.cashier) return false;
        if (q) {
          const hay = `${t.invoiceNo} ${t.cashierName} ${t.productSummary}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }).sort((a, b) => (b.createdAt || b.date).localeCompare(a.createdAt || a.date));

      const totalNominal = filtered.reduce((s, t) => s + Number(t.total), 0);

      container.innerHTML = `
        <div class="summary-strip">
          <div class="summary-box"><span>Total Transaksi Ditampilkan</span><strong>${filtered.length}</strong></div>
          <div class="summary-box"><span>Total Nilai Penjualan</span><strong class="text-coffee">${CC.formatRupiah(totalNominal)}</strong></div>
          <div class="summary-box"><span>Hak Akses</span><strong style="font-size:15px;">${isAdmin ? 'Semua Kasir (Admin)' : `Transaksi ${CC.esc(user.name)}`}</strong></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="filter-group">
              <div class="input-icon-wrap" style="width:230px;">
                ${CC.icon('search', 15)}
                <input id="tx-search" type="text" class="form-control" style="padding-top:7px;padding-bottom:7px;" placeholder="Cari no. / produk / kasir..." value="${CC.esc(txState.search)}" />
              </div>
              <input id="tx-date" type="date" class="form-control" style="width:155px;padding:7px 10px;" value="${txState.date}" />
              ${txState.date ? `<button type="button" class="btn btn-soft btn-xs" id="tx-clear-date">Reset Tgl</button>` : ''}
            </div>
            <div class="filter-group">
              <select id="tx-method" class="form-control" style="width:130px;padding:7px 10px;">
                <option value="all" ${txState.method === 'all' ? 'selected' : ''}>Semua Metode</option>
                <option value="Tunai" ${txState.method === 'Tunai' ? 'selected' : ''}>Tunai</option>
                <option value="QRIS" ${txState.method === 'QRIS' ? 'selected' : ''}>QRIS</option>
              </select>
              ${isAdmin ? `
                <select id="tx-cashier" class="form-control" style="width:155px;padding:7px 10px;">
                  <option value="all">Semua Kasir</option>
                  ${cashierNames.map(n => `<option value="${CC.esc(n)}" ${txState.cashier === n ? 'selected' : ''}>${CC.esc(n)}</option>`).join('')}
                </select>
              ` : ''}
              <button type="button" class="btn btn-secondary btn-sm" id="tx-export-btn">${CC.icon('download', 15)} Export Excel</button>
            </div>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>No. Transaksi</th>
                  <th>Tanggal & Waktu</th>
                  <th>Kasir</th>
                  <th>Daftar Produk</th>
                  <th>Metode</th>
                  <th class="text-right">Total</th>
                  <th class="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length ? filtered.map(t => `
                  <tr>
                    <td><strong class="text-coffee">${CC.esc(t.invoiceNo)}</strong></td>
                    <td>${CC.formatDateTimeID(t.createdAt)}</td>
                    <td>${CC.esc(t.cashierName)}</td>
                    <td style="max-width:260px;">${CC.esc(t.productSummary)}</td>
                    <td><span class="badge ${t.paymentMethod === 'QRIS' ? 'badge-info' : 'badge-success'}">${CC.esc(t.paymentMethod)}</span></td>
                    <td class="text-right fw-700">${CC.formatRupiah(t.total)}</td>
                    <td class="text-right">
                      <div class="table-actions">
                        <button type="button" class="btn btn-soft btn-xs" data-tx-detail="${t.id}">${CC.icon('eye', 14)} Detail</button>
                        ${isAdmin ? `<button type="button" class="icon-btn sm danger" data-tx-void="${t.id}" title="Batalkan & Kembalikan Stok">${CC.icon('trash', 14)}</button>` : ''}
                      </div>
                    </td>
                  </tr>
                `).join('') : `<tr><td colspan="7"><div class="empty-state">${CC.icon('history', 36)}<h4>Belum Ada Transaksi</h4><p>Riwayat transaksi akan tampil otomatis setelah penjualan dilakukan.</p></div></td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      `;

      document.getElementById('tx-search').addEventListener('input', (e) => {
        txState.search = e.target.value;
        const pos = e.target.selectionStart;
        draw();
        const ns = document.getElementById('tx-search');
        ns.focus(); ns.setSelectionRange(pos, pos);
      });
      document.getElementById('tx-date').onchange = (e) => { txState.date = e.target.value; draw(); };
      const clr = document.getElementById('tx-clear-date');
      if (clr) clr.onclick = () => { txState.date = ''; draw(); };
      document.getElementById('tx-method').onchange = (e) => { txState.method = e.target.value; draw(); };
      const cs = document.getElementById('tx-cashier');
      if (cs) cs.onchange = (e) => { txState.cashier = e.target.value; draw(); };
      document.getElementById('tx-export-btn').onclick = async () => {
        const fn = await CC.Excel.exportSingle('transactions', {
          customRows: filtered,
          restrictCashierId: isAdmin ? null : user.id,
          userName: user.name
        });
        CC.toast(`Riwayat transaksi diekspor ke ${fn}.`, 'success');
      };

      container.querySelectorAll('[data-tx-detail]').forEach(btn => {
        btn.onclick = () => {
          const tx = transactions.find(t => t.id === btn.dataset.txDetail);
          if (!tx) return;
          const items = txItems.filter(it => it.transactionId === tx.id);
          CC.Views.openReceiptModal(tx, items);
        };
      });

      container.querySelectorAll('[data-tx-void]').forEach(btn => {
        btn.onclick = async () => {
          const tx = transactions.find(t => t.id === btn.dataset.txVoid);
          if (!tx) return;
          const ok = await CC.confirmDialog({
            title: 'Batalkan Transaksi',
            message: `Yakin membatalkan transaksi <b>${CC.esc(tx.invoiceNo)}</b> (${CC.formatRupiah(tx.total)})?<br/>Pemasukan terkait akan dihapus dan stok bahan baku akan <b>dikembalikan otomatis</b>.`,
            confirmText: 'Ya, Batalkan Transaksi',
            danger: true
          });
          if (ok) {
            await CC.DB.voidTransaction(tx.id, user.name);
            await CC.App.refreshAlerts();
            CC.toast(`Transaksi ${tx.invoiceNo} dibatalkan & stok dikembalikan.`, 'success');
            renderTransactions(container);
          }
        };
      });
    };

    draw();
  }

  // ---------------- MANAJEMEN AKUN & PENGATURAN (ADMIN) ----------------
  const setState = { tab: 'users' }; // users | store

  async function renderSettings(container) {
    const [users, settings] = await Promise.all([
      CC.DB.getAll('users'),
      CC.DB.getSettings()
    ]);
    const currentUser = CC.App.getCurrentUser();

    const openUserModal = (existing = null) => {
      const isEdit = Boolean(existing);
      CC.openModal({
        title: isEdit ? `Edit Akun: ${existing.name}` : 'Tambah Akun Baru',
        size: 'sm',
        bodyHtml: `
          <div class="form-group">
            <label class="form-label">Nama Lengkap *</label>
            <input id="usr-name" type="text" class="form-control" value="${CC.esc(existing ? existing.name : '')}" placeholder="Nama pengguna" />
          </div>
          <div class="form-group">
            <label class="form-label">Username *</label>
            <input id="usr-username" type="text" class="form-control" value="${CC.esc(existing ? existing.username : '')}" placeholder="Tanpa spasi (huruf kecil)" ${isEdit ? 'disabled' : ''} />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Hak Akses (Role) *</label>
              <select id="usr-role" class="form-control">
                <option value="kasir" ${existing && existing.role === 'kasir' ? 'selected' : ''}>Kasir</option>
                <option value="admin" ${existing && existing.role === 'admin' ? 'selected' : ''}>Admin</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Status Akun</label>
              <select id="usr-active" class="form-control">
                <option value="true" ${!existing || existing.active !== false ? 'selected' : ''}>Aktif</option>
                <option value="false" ${existing && existing.active === false ? 'selected' : ''}>Nonaktif</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">${isEdit ? 'Password Baru (kosongkan jika tidak diubah)' : 'Password *'}</label>
            <input id="usr-pass" type="password" class="form-control" placeholder="Minimal 6 karakter" />
          </div>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" onclick="CC.closeModal()">Batal</button>
          <button type="button" class="btn btn-primary" id="usr-save-btn">${CC.icon('check', 16)} Simpan Akun</button>
        `,
        onOpen: () => {
          document.getElementById('usr-save-btn').onclick = async () => {
            const name = document.getElementById('usr-name').value.trim();
            const username = document.getElementById('usr-username').value.trim().toLowerCase();
            const role = document.getElementById('usr-role').value;
            const active = document.getElementById('usr-active').value === 'true';
            const pass = document.getElementById('usr-pass').value;

            if (!name) { CC.toast('Nama lengkap wajib diisi.', 'warning'); return; }
            if (!isEdit) {
              if (!username || /\s/.test(username)) { CC.toast('Username wajib diisi tanpa spasi.', 'warning'); return; }
              if (users.some(u => u.username.toLowerCase() === username)) { CC.toast('Username sudah digunakan.', 'warning'); return; }
              if (pass.length < 6) { CC.toast('Password minimal 6 karakter.', 'warning'); return; }
              const salt = 'salt_' + CC.uid('u');
              await CC.DB.add('users', {
                id: CC.uid('usr'),
                name, username, role, active, salt,
                passwordHash: await CC.hashPassword(pass, salt),
                createdAt: new Date().toISOString()
              });
            } else {
              const upd = { ...existing, name, role, active };
              if (pass) {
                if (pass.length < 6) { CC.toast('Password baru minimal 6 karakter.', 'warning'); return; }
                upd.passwordHash = await CC.hashPassword(pass, existing.salt);
              }
              await CC.DB.put('users', upd);
            }
            CC.closeModal();
            CC.toast(isEdit ? 'Akun berhasil diperbarui.' : 'Akun baru berhasil dibuat.', 'success');
            renderSettings(container);
          };
        }
      });
    };

    const draw = () => {
      container.innerHTML = `
        <div class="toolbar">
          <div class="tab-pills">
            <button type="button" class="tab-pill ${setState.tab === 'users' ? 'active' : ''}" data-stab="users">Akun Pengguna (Admin & Kasir)</button>
            <button type="button" class="tab-pill ${setState.tab === 'store' ? 'active' : ''}" data-stab="store">Profil Toko & Backup Database</button>
          </div>
          ${setState.tab === 'users' ? `
            <div class="flex gap-2">
              <button type="button" class="btn btn-secondary btn-sm" id="usr-export-btn">${CC.icon('download', 15)} Export Excel</button>
              <button type="button" class="btn btn-primary btn-sm" id="usr-add-btn">${CC.icon('plus', 16)} Tambah Akun</button>
            </div>
          ` : ''}
        </div>

        ${setState.tab === 'users' ? `
          <div class="card">
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Nama Lengkap</th>
                    <th>Username</th>
                    <th>Hak Akses</th>
                    <th class="text-center">Status</th>
                    <th class="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  ${users.map(u => `
                    <tr>
                      <td class="fw-700">${CC.esc(u.name)} ${u.id === currentUser.id ? '<span class="badge badge-coffee">Anda</span>' : ''}</td>
                      <td><code>${CC.esc(u.username)}</code></td>
                      <td><span class="badge ${u.role === 'admin' ? 'badge-dark' : 'badge-info'}">${u.role === 'admin' ? 'Admin' : 'Kasir'}</span></td>
                      <td class="text-center"><span class="badge ${u.active !== false ? 'badge-success' : 'badge-muted'}">${u.active !== false ? 'Aktif' : 'Nonaktif'}</span></td>
                      <td class="text-right">
                        <div class="table-actions">
                          <button type="button" class="icon-btn sm" data-uedit="${u.id}" title="Edit / Reset Password">${CC.icon('edit', 14)}</button>
                          <button type="button" class="icon-btn sm danger" data-udel="${u.id}" title="Hapus" ${u.id === currentUser.id ? 'disabled' : ''}>${CC.icon('trash', 14)}</button>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : `
          <div class="two-col-grid">
            <div class="card">
              <div class="card-header"><div class="card-title">${CC.icon('coffee', 18)} Identitas & Struk Toko</div></div>
              <div class="card-body">
                <div class="form-group">
                  <label class="form-label">Nama Coffee Shop</label>
                  <input id="st-name" type="text" class="form-control" value="${CC.esc(settings.storeName)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Tagline</label>
                  <input id="st-tag" type="text" class="form-control" value="${CC.esc(settings.tagline)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Alamat Outlet</label>
                  <input id="st-addr" type="text" class="form-control" value="${CC.esc(settings.address)}" />
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label">No. Telepon</label>
                    <input id="st-phone" type="text" class="form-control" value="${CC.esc(settings.phone)}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Label QRIS</label>
                    <input id="st-qris" type="text" class="form-control" value="${CC.esc(settings.qrisLabel)}" />
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Pesan Footer Struk</label>
                  <input id="st-footer" type="text" class="form-control" value="${CC.esc(settings.receiptFooter)}" />
                </div>
                <button type="button" class="btn btn-primary" id="st-save-btn">${CC.icon('check', 16)} Simpan Pengaturan</button>
              </div>
            </div>

            <div class="card">
              <div class="card-header"><div class="card-title">${CC.icon('layers', 18)} Manajemen Database (IndexedDB)</div></div>
              <div class="card-body" style="display:flex;flex-direction:column;gap:14px;">
                <p class="text-muted" style="font-size:13px;">Seluruh data transaksi, keuangan, resep, dan stok tersimpan permanen di database browser (<code>cozy_coffee_db</code>) dan tidak akan hilang saat halaman di-refresh.</p>
                <div style="background:var(--cream-50);border:1px solid var(--border);border-radius:12px;padding:14px;">
                  <strong>Backup Data (.json)</strong>
                  <p class="form-hint mb-2">Unduh seluruh isi database sebagai file cadangan.</p>
                  <button type="button" class="btn btn-secondary btn-sm" id="db-export-btn">${CC.icon('download', 15)} Ekspor Backup JSON</button>
                </div>
                <div style="background:var(--cream-50);border:1px solid var(--border);border-radius:12px;padding:14px;">
                  <strong>Pulihkan Data (.json)</strong>
                  <p class="form-hint mb-2">Impor file backup Cozy Coffee yang pernah diunduh.</p>
                  <input id="db-import-file" type="file" accept=".json,application/json" class="form-control" style="padding:7px;" />
                </div>
                <div style="background:var(--danger-bg);border:1px solid rgba(184,58,58,0.2);border-radius:12px;padding:14px;">
                  <strong class="text-danger">Reset ke Data Demo Awal</strong>
                  <p class="form-hint mb-2">Menghapus data saat ini dan mengisi ulang contoh data awal Cozy Coffee.</p>
                  <button type="button" class="btn btn-danger btn-sm" id="db-reset-btn">${CC.icon('refresh', 15)} Reset Data Demo</button>
                </div>
              </div>
            </div>
          </div>
        `}
      `;

      container.querySelectorAll('[data-stab]').forEach(b => { b.onclick = () => { setState.tab = b.dataset.stab; draw(); }; });

      if (setState.tab === 'users') {
        document.getElementById('usr-add-btn').onclick = () => openUserModal(null);
        document.getElementById('usr-export-btn').onclick = async () => {
          const fn = await CC.Excel.exportSingle('users', { userName: currentUser.name });
          CC.toast(`Data pengguna diekspor ke ${fn}.`, 'success');
        };
        container.querySelectorAll('[data-uedit]').forEach(b => { b.onclick = () => openUserModal(users.find(u => u.id === b.dataset.uedit)); });
        container.querySelectorAll('[data-udel]').forEach(b => {
          b.onclick = async () => {
            const u = users.find(x => x.id === b.dataset.udel);
            if (!u || u.id === currentUser.id) return;
            const ok = await CC.confirmDialog({
              title: 'Hapus Akun',
              message: `Yakin ingin menghapus akun <b>${CC.esc(u.name)}</b> (<code>${CC.esc(u.username)}</code>)?`,
              confirmText: 'Ya, Hapus',
              danger: true
            });
            if (ok) {
              await CC.DB.remove('users', u.id);
              CC.toast('Akun berhasil dihapus.', 'success');
              renderSettings(container);
            }
          };
        });
      } else {
        document.getElementById('st-save-btn').onclick = async () => {
          await CC.DB.saveSettings({
            storeName: document.getElementById('st-name').value.trim() || 'Cozy Coffee',
            tagline: document.getElementById('st-tag').value.trim(),
            address: document.getElementById('st-addr').value.trim(),
            phone: document.getElementById('st-phone').value.trim(),
            qrisLabel: document.getElementById('st-qris').value.trim(),
            receiptFooter: document.getElementById('st-footer').value.trim()
          });
          CC.toast('Pengaturan toko berhasil disimpan.', 'success');
        };
        document.getElementById('db-export-btn').onclick = async () => {
          const dump = await CC.DB.exportAll();
          CC.triggerDownload(
            new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' }),
            `Backup_CozyCoffee_${CC.getTodayISO()}.json`
          );
          CC.toast('Backup database JSON berhasil diunduh.', 'success');
        };
        document.getElementById('db-import-file').onchange = async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            const ok = await CC.confirmDialog({
              title: 'Pulihkan Backup',
              message: 'Data saat ini akan diganti dengan isi file backup. Lanjutkan?',
              confirmText: 'Ya, Pulihkan'
            });
            if (!ok) return;
            await CC.DB.importAll(parsed);
            await CC.App.refreshAlerts();
            CC.toast('Database berhasil dipulihkan!', 'success');
            renderSettings(container);
          } catch (err) {
            CC.toast('Gagal memulihkan backup: ' + err.message, 'danger');
          }
        };
        document.getElementById('db-reset-btn').onclick = async () => {
          const ok = await CC.confirmDialog({
            title: 'Reset ke Data Demo',
            message: 'Semua perubahan Anda akan dihapus dan dikembalikan ke data contoh awal Cozy Coffee. Lanjutkan?',
            confirmText: 'Ya, Reset',
            danger: true
          });
          if (!ok) return;
          await CC.Seed.seedIfEmpty(true);
          await CC.App.refreshAlerts();
          CC.toast('Data demo berhasil direset ulang.', 'success');
          renderSettings(container);
        };
      }
    };

    draw();
  }

  CC.Views = CC.Views || {};
  Object.assign(CC.Views, {
    renderInventory,
    renderProducts,
    renderTransactions,
    renderSettings
  });
})(window.CC);
