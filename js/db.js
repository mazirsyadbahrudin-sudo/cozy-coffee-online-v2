/* ============================================================
   COZY COFFEE — IndexedDB Database Layer (cozy_coffee_db)
   Stores: users, categories, products, ingredients, recipes,
           stock_movements, transactions, transaction_items,
           incomes, expenses, settings
   ============================================================ */
window.CC = window.CC || {};

(function (CC) {
  'use strict';

  const DB_NAME = 'cozy_coffee_db';
  const DB_VERSION = 2;

  const STORES = [
    { name: 'users', keyPath: 'id', indexes: [{ name: 'username', keyPath: 'username', unique: true }] },
    { name: 'categories', keyPath: 'id', indexes: [{ name: 'name', keyPath: 'name', unique: false }] },
    { name: 'products', keyPath: 'id', indexes: [{ name: 'categoryId', keyPath: 'categoryId', unique: false }] },
    { name: 'ingredients', keyPath: 'id', indexes: [{ name: 'name', keyPath: 'name', unique: false }] },
    { name: 'recipes', keyPath: 'id', indexes: [{ name: 'productId', keyPath: 'productId', unique: false }, { name: 'ingredientId', keyPath: 'ingredientId', unique: false }] },
    { name: 'stock_movements', keyPath: 'id', indexes: [{ name: 'ingredientId', keyPath: 'ingredientId', unique: false }, { name: 'date', keyPath: 'date', unique: false }] },
    { name: 'transactions', keyPath: 'id', indexes: [{ name: 'date', keyPath: 'date', unique: false }, { name: 'invoiceNo', keyPath: 'invoiceNo', unique: true }] },
    { name: 'transaction_items', keyPath: 'id', indexes: [{ name: 'transactionId', keyPath: 'transactionId', unique: false }, { name: 'productId', keyPath: 'productId', unique: false }] },
    { name: 'incomes', keyPath: 'id', indexes: [{ name: 'date', keyPath: 'date', unique: false }, { name: 'transactionId', keyPath: 'transactionId', unique: false }] },
    { name: 'expenses', keyPath: 'id', indexes: [{ name: 'date', keyPath: 'date', unique: false }, { name: 'category', keyPath: 'category', unique: false }] },
    { name: 'sync_logs', keyPath: 'id', indexes: [{ name: 'date', keyPath: 'date', unique: false }, { name: 'action', keyPath: 'action', unique: false }] },
    { name: 'settings', keyPath: 'key', indexes: [] }
  ];

  let dbInstance = null;

  function open() {
    if (dbInstance) return Promise.resolve(dbInstance);
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        STORES.forEach(s => {
          if (!db.objectStoreNames.contains(s.name)) {
            const os = db.createObjectStore(s.name, { keyPath: s.keyPath });
            s.indexes.forEach(idx => os.createIndex(idx.name, idx.keyPath, { unique: idx.unique }));
          }
        });
      };
      req.onsuccess = (e) => {
        dbInstance = e.target.result;
        dbInstance.onversionchange = () => {
          dbInstance.close();
          dbInstance = null;
        };
        resolve(dbInstance);
      };
      req.onerror = () => reject(req.error || new Error('Gagal membuka IndexedDB.'));
    });
  }

  function reqToPromise(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function getAll(storeName) {
    const db = await open();
    return reqToPromise(db.transaction(storeName, 'readonly').objectStore(storeName).getAll());
  }

  async function getById(storeName, id) {
    const db = await open();
    return reqToPromise(db.transaction(storeName, 'readonly').objectStore(storeName).get(id));
  }

  async function getByIndex(storeName, indexName, value) {
    const db = await open();
    const idx = db.transaction(storeName, 'readonly').objectStore(storeName).index(indexName);
    return reqToPromise(idx.getAll(value));
  }

  async function add(storeName, record) {
    const db = await open();
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).add(record);
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function put(storeName, record) {
    const db = await open();
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(record);
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function bulkPut(storeName, records) {
    if (!records || !records.length) return;
    const db = await open();
    const tx = db.transaction(storeName, 'readwrite');
    const os = tx.objectStore(storeName);
    records.forEach(r => os.put(r));
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function remove(storeName, id) {
    const db = await open();
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function clearStore(storeName) {
    const db = await open();
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function clearAll() {
    const db = await open();
    const names = STORES.map(s => s.name);
    const tx = db.transaction(names, 'readwrite');
    names.forEach(n => tx.objectStore(n).clear());
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getSettings() {
    const all = await getAll('settings');
    const obj = {};
    all.forEach(s => { obj[s.key] = s.value; });
    return Object.assign({
      storeName: 'Cozy Coffee',
      tagline: 'Kopi Hangat, Hari Lebih Nikmat',
      address: 'Jl. Dago Pakar No. 24, Bandung',
      phone: '0812-3456-7890',
      receiptFooter: 'Terima kasih atas kunjungan Anda!',
      qrisLabel: 'NMID: ID1026123456789'
    }, obj);
  }

  async function saveSettings(map) {
    const records = Object.keys(map).map(k => ({ key: k, value: map[k] }));
    await bulkPut('settings', records);
  }

  async function exportAll() {
    const dump = { _app: 'Cozy Coffee', _version: 1, _exportedAt: new Date().toISOString(), data: {} };
    for (const s of STORES) {
      dump.data[s.name] = await getAll(s.name);
    }
    return dump;
  }

  async function importAll(dump) {
    if (!dump || !dump.data || typeof dump.data !== 'object') {
      throw new Error('Format file backup tidak valid.');
    }
    await clearAll();
    for (const s of STORES) {
      if (Array.isArray(dump.data[s.name])) {
        await bulkPut(s.name, dump.data[s.name]);
      }
    }
  }

  // Compute maximum servings possible for a product given current recipes & ingredients
  function computeMaxServings(productId, recipes, ingMap) {
    const prodRecipes = recipes.filter(r => r.productId === productId);
    if (!prodRecipes.length) return null; // unlimited / no recipe linked
    let minCap = Infinity;
    for (const r of prodRecipes) {
      const ing = ingMap[r.ingredientId];
      if (!ing) continue;
      const neededInIngUnit = CC.convertUnit(r.amount, r.unit, ing.unit);
      if (neededInIngUnit <= 0) continue;
      const possible = Math.floor((Number(ing.stock) || 0) / neededInIngUnit);
      if (possible < minCap) minCap = possible;
    }
    return minCap === Infinity ? null : Math.max(0, minCap);
  }

  // Check if a cart has sufficient ingredient stock (accumulated across all items)
  function evaluateCartStock(cartItems, recipes, ingredients) {
    const ingMap = {};
    ingredients.forEach(i => { ingMap[i.id] = i; });
    const usageMap = {}; // ingredientId -> { ingredient, required, unit }

    for (const ci of cartItems) {
      const pRecipes = recipes.filter(r => r.productId === ci.productId);
      for (const r of pRecipes) {
        const ing = ingMap[r.ingredientId];
        if (!ing) continue;
        const needInIngUnit = CC.convertUnit(Number(r.amount) * Number(ci.qty), r.unit, ing.unit);
        if (!usageMap[ing.id]) {
          usageMap[ing.id] = { ingredient: ing, required: 0 };
        }
        usageMap[ing.id].required += needInIngUnit;
      }
    }

    const shortages = [];
    const usage = Object.values(usageMap);
    for (const u of usage) {
      const avail = Number(u.ingredient.stock) || 0;
      if (u.required > avail + 1e-6) {
        shortages.push({
          ingredientId: u.ingredient.id,
          name: u.ingredient.name,
          required: Number(u.required.toFixed(2)),
          available: Number(avail.toFixed(2)),
          unit: u.ingredient.unit
        });
      }
    }
    return { ok: shortages.length === 0, shortages, usage };
  }

  // Generate unique invoice number CC-YYYYMMDD-XXX
  function buildInvoiceNo(existingTxs, dateISO) {
    const clean = dateISO.replace(/-/g, '');
    const prefix = `CC-${clean}-`;
    let maxSeq = 0;
    existingTxs.forEach(t => {
      if (t.invoiceNo && t.invoiceNo.startsWith(prefix)) {
        const num = parseInt(t.invoiceNo.slice(prefix.length), 10);
        if (num > maxSeq) maxSeq = num;
      }
    });
    return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
  }

  // Atomic Sale Transaction (validates stock, deducts ingredients, records income & movements)
  async function processSale({ items, discountType, discountValue, paymentMethod, cashPaid, cashier, note = '' }) {
    if (!items || !items.length) throw new Error('Keranjang belanja masih kosong.');

    const db = await open();
    const storeNames = ['products', 'recipes', 'ingredients', 'transactions', 'transaction_items', 'incomes', 'stock_movements'];

    const [products, recipes, ingredients, existingTxs] = await Promise.all([
      getAll('products'), getAll('recipes'), getAll('ingredients'), getAll('transactions')
    ]);

    const prodMap = {};
    products.forEach(p => { prodMap[p.id] = p; });

    // Calculate totals strictly from stored product prices
    const cleanItems = items.map(ci => {
      const prod = prodMap[ci.productId];
      if (!prod) throw new Error('Salah satu produk tidak ditemukan.');
      if (!prod.available) throw new Error(`Produk "${prod.name}" sedang tidak tersedia.`);
      const qty = Math.floor(Number(ci.qty) || 0);
      if (qty <= 0) throw new Error(`Jumlah "${prod.name}" tidak valid.`);
      return {
        productId: prod.id,
        productName: prod.name,
        categoryId: prod.categoryId,
        unitPrice: Number(prod.price),
        qty,
        subtotal: Number(prod.price) * qty
      };
    });

    const subtotal = cleanItems.reduce((s, i) => s + i.subtotal, 0);
    let discountAmount = 0;
    const dVal = Math.max(0, Number(discountValue) || 0);
    if (discountType === 'percent') {
      discountAmount = Math.round(subtotal * Math.min(100, dVal) / 100);
    } else {
      discountAmount = Math.min(subtotal, Math.round(dVal));
    }
    const total = Math.max(0, subtotal - discountAmount);

    const paid = paymentMethod === 'QRIS' ? total : Math.round(Number(cashPaid) || 0);
    if (paymentMethod === 'Tunai' && paid < total) {
      throw new Error('Nominal uang pelanggan kurang dari total pembayaran.');
    }
    const changeAmount = Math.max(0, paid - total);

    // Check ingredient stock across cart
    const stockCheck = evaluateCartStock(cleanItems, recipes, ingredients);
    if (!stockCheck.ok) {
      const msg = stockCheck.shortages.map(s =>
        `${s.name} (butuh ${CC.formatStockQty(s.required, s.unit)}, sisa ${CC.formatStockQty(s.available, s.unit)})`
      ).join(', ');
      const err = new Error('Stok bahan baku tidak mencukupi: ' + msg);
      err.shortages = stockCheck.shortages;
      throw err;
    }

    const nowISO = new Date().toISOString();
    const today = CC.getTodayISO();
    const txId = CC.uid('tx');
    const invoiceNo = buildInvoiceNo(existingTxs, today);

    const txRecord = {
      id: txId,
      invoiceNo,
      date: today,
      createdAt: nowISO,
      cashierId: cashier.id,
      cashierName: cashier.name,
      subtotal,
      discountType: discountType || 'nominal',
      discountValue: dVal,
      discountAmount,
      total,
      paymentMethod,
      cashPaid: paid,
      changeAmount,
      itemCount: cleanItems.reduce((s, i) => s + i.qty, 0),
      productSummary: cleanItems.map(i => `${i.productName} (${i.qty}x)`).join(', '),
      status: 'Selesai',
      note: note.trim()
    };

    const txItems = cleanItems.map(ci => ({
      id: CC.uid('txi'),
      transactionId: txId,
      invoiceNo,
      date: today,
      ...ci
    }));

    const incomeRecord = {
      id: CC.uid('inc'),
      transactionId: txId,
      invoiceNo,
      date: today,
      createdAt: nowISO,
      productSummary: txRecord.productSummary,
      totalQty: txRecord.itemCount,
      amount: total,
      paymentMethod,
      cashierName: cashier.name
    };

    // Perform atomic write across all stores
    const tx = db.transaction(storeNames, 'readwrite');
    tx.objectStore('transactions').add(txRecord);
    const txiStore = tx.objectStore('transaction_items');
    txItems.forEach(it => txiStore.add(it));
    tx.objectStore('incomes').add(incomeRecord);

    const ingStore = tx.objectStore('ingredients');
    const movStore = tx.objectStore('stock_movements');

    stockCheck.usage.forEach(u => {
      const before = Number(u.ingredient.stock) || 0;
      const after = Math.max(0, Number((before - u.required).toFixed(3)));
      const updatedIng = Object.assign({}, u.ingredient, { stock: after, updatedAt: nowISO });
      ingStore.put(updatedIng);
      movStore.add({
        id: CC.uid('mov'),
        ingredientId: u.ingredient.id,
        ingredientName: u.ingredient.name,
        type: 'keluar',
        source: 'penjualan',
        qty: Number(u.required.toFixed(3)),
        unit: u.ingredient.unit,
        stockBefore: Number(before.toFixed(3)),
        stockAfter: after,
        date: today,
        createdAt: nowISO,
        referenceNo: invoiceNo,
        userName: cashier.name,
        note: `Penjualan ${invoiceNo}`
      });
    });

    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Gagal menyimpan transaksi.'));
    });

    return { transaction: txRecord, items: txItems };
  }

  // Manual Stock Adjustment (+ Restok / - Pengurangan) with optional auto-expense
  async function adjustStock({ ingredientId, qty, mode, userName, note = '', date = null, recordExpense = false, expenseAmount = 0 }) {
    const ing = await getById('ingredients', ingredientId);
    if (!ing) throw new Error('Bahan baku tidak ditemukan.');
    const amount = Number(qty);
    if (!isFinite(amount) || amount <= 0) throw new Error('Jumlah perubahan stok harus lebih dari 0.');

    const before = Number(ing.stock) || 0;
    const isIn = mode === 'masuk';
    const after = isIn ? Number((before + amount).toFixed(3)) : Number((before - amount).toFixed(3));
    if (after < 0) throw new Error(`Stok tidak boleh negatif (sisa saat ini ${CC.formatStockQty(before, ing.unit)}).`);

    const nowISO = new Date().toISOString();
    const dISO = date || CC.getTodayISO();
    const stores = ['ingredients', 'stock_movements'];
    if (isIn && recordExpense && Number(expenseAmount) > 0) stores.push('expenses');

    const db = await open();
    const tx = db.transaction(stores, 'readwrite');
    tx.objectStore('ingredients').put(Object.assign({}, ing, { stock: after, updatedAt: nowISO }));
    tx.objectStore('stock_movements').add({
      id: CC.uid('mov'),
      ingredientId: ing.id,
      ingredientName: ing.name,
      type: isIn ? 'masuk' : 'keluar',
      source: 'manual',
      qty: amount,
      unit: ing.unit,
      stockBefore: before,
      stockAfter: after,
      date: dISO,
      createdAt: nowISO,
      referenceNo: isIn ? 'RESTOK' : 'ADJ-OUT',
      userName: userName || 'Admin',
      note: note.trim() || (isIn ? 'Penambahan stok manual' : 'Pengurangan stok manual')
    });

    if (isIn && recordExpense && Number(expenseAmount) > 0) {
      tx.objectStore('expenses').add({
        id: CC.uid('exp'),
        title: `Pembelian ${ing.name} (${CC.formatStockQty(amount, ing.unit)})`,
        category: 'Pembelian bahan baku',
        amount: Math.round(Number(expenseAmount)),
        date: dISO,
        createdAt: nowISO,
        note: note.trim() || `Otomatis dari restok bahan baku ${ing.name}`
      });
    }

    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // Save product recipes cleanly (replaces old rows for productId)
  async function saveProductRecipes(productId, recipeRows) {
    const existing = await getByIndex('recipes', 'productId', productId);
    const db = await open();
    const tx = db.transaction('recipes', 'readwrite');
    const os = tx.objectStore('recipes');
    existing.forEach(r => os.delete(r.id));
    recipeRows.forEach(r => {
      if (r.ingredientId && Number(r.amount) > 0) {
        os.add({
          id: CC.uid('rcp'),
          productId,
          ingredientId: r.ingredientId,
          amount: Number(r.amount),
          unit: r.unit
        });
      }
    });
    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // Void / Delete transaction (Admin only) with automatic stock rollback
  async function voidTransaction(txId, userName) {
    const txRec = await getById('transactions', txId);
    if (!txRec) throw new Error('Transaksi tidak ditemukan.');
    const items = await getByIndex('transaction_items', 'transactionId', txId);
    const incomes = await getByIndex('incomes', 'transactionId', txId);
    const [recipes, ingredients] = await Promise.all([getAll('recipes'), getAll('ingredients')]);

    const ingMap = {};
    ingredients.forEach(i => { ingMap[i.id] = i; });
    const restoreMap = {};
    items.forEach(it => {
      recipes.filter(r => r.productId === it.productId).forEach(r => {
        const ing = ingMap[r.ingredientId];
        if (!ing) return;
        const amt = CC.convertUnit(r.amount * it.qty, r.unit, ing.unit);
        restoreMap[ing.id] = (restoreMap[ing.id] || 0) + amt;
      });
    });

    const db = await open();
    const nowISO = new Date().toISOString();
    const today = CC.getTodayISO();
    const t = db.transaction(['transactions', 'transaction_items', 'incomes', 'ingredients', 'stock_movements'], 'readwrite');
    t.objectStore('transactions').delete(txId);
    items.forEach(it => t.objectStore('transaction_items').delete(it.id));
    incomes.forEach(inc => t.objectStore('incomes').delete(inc.id));

    const ingStore = t.objectStore('ingredients');
    const movStore = t.objectStore('stock_movements');
    Object.keys(restoreMap).forEach(ingId => {
      const ing = ingMap[ingId];
      const delta = Number(restoreMap[ingId].toFixed(3));
      const before = Number(ing.stock) || 0;
      const after = Number((before + delta).toFixed(3));
      ingStore.put(Object.assign({}, ing, { stock: after, updatedAt: nowISO }));
      movStore.add({
        id: CC.uid('mov'),
        ingredientId: ing.id,
        ingredientName: ing.name,
        type: 'masuk',
        source: 'pembatalan',
        qty: delta,
        unit: ing.unit,
        stockBefore: before,
        stockAfter: after,
        date: today,
        createdAt: nowISO,
        referenceNo: txRec.invoiceNo,
        userName: userName || 'Admin',
        note: `Pengembalian stok pembatalan ${txRec.invoiceNo}`
      });
    });

    await new Promise((resolve, reject) => {
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  }

  // Get Low / Empty Stock Ingredients
  async function getLowStockIngredients() {
    const all = await getAll('ingredients');
    return all
      .filter(i => Number(i.stock) <= Number(i.minStock))
      .sort((a, b) => (a.stock / Math.max(1, a.minStock)) - (b.stock / Math.max(1, b.minStock)));
  }

  // Record Excel sync activity log + update lastExcelSyncAt setting
  async function logSync({ action, scope, fileName, recordCount, status = 'Berhasil', userName = 'Admin', note = '' }) {
    const nowISO = new Date().toISOString();
    const rec = {
      id: CC.uid('sync'),
      action,
      scope,
      fileName,
      recordCount: Number(recordCount) || 0,
      status,
      userName,
      note,
      date: CC.getTodayISO(),
      createdAt: nowISO
    };
    await add('sync_logs', rec);
    await saveSettings({ lastExcelSyncAt: nowISO, lastExcelSyncScope: scope });
    return rec;
  }

  CC.DB = {
    open, getAll, getById, getByIndex, add, put, bulkPut, remove, clearStore, clearAll,
    getSettings, saveSettings, exportAll, importAll,
    computeMaxServings, evaluateCartStock,
    processSale, adjustStock, saveProductRecipes, voidTransaction, getLowStockIngredients,
    logSync
  };
})(window.CC);
