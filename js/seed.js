/* ============================================================
   COZY COFFEE — Realistic Seed Data Generator (IndexedDB)
   Anchored dynamically to today's date so Dashboard is always alive
   ============================================================ */
window.CC = window.CC || {};

(function (CC) {
  'use strict';

  const EXPENSE_CATEGORIES = [
    'Pembelian bahan baku',
    'Gaji karyawan',
    'Listrik dan air',
    'Sewa tempat',
    'Perawatan peralatan',
    'Biaya operasional lainnya'
  ];

  // Deterministic pseudo-random helper
  function createRng(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  async function seedIfEmpty(force = false) {
    const existingUsers = await CC.DB.getAll('users');
    if (!force && existingUsers.length > 0) return false;
    if (force) await CC.DB.clearAll();

    const today = CC.getTodayISO();
    const curMonth = CC.getMonthKey(today);
    const nowISO = new Date().toISOString();
    const rng = createRng(20261221);

    // 1. Settings
    await CC.DB.saveSettings({
      storeName: 'Cozy Coffee',
      tagline: 'Kopi Hangat, Hari Lebih Nikmat',
      address: 'Jl. Dago Pakar No. 24, Bandung',
      phone: '0812-3456-7890',
      receiptFooter: 'Terima kasih atas kunjungan Anda!',
      qrisLabel: 'NMID: ID1026123456789'
    });

    // 2. Users (salted SHA-256 hashes)
    const users = [
      {
        id: 'usr_admin',
        name: 'Budi Santoso',
        username: 'admin',
        salt: 'salt_admin_cc',
        passwordHash: await CC.hashPassword('admin123', 'salt_admin_cc'),
        role: 'admin',
        active: true,
        createdAt: nowISO
      },
      {
        id: 'usr_kasir1',
        name: 'Rani Wijaya',
        username: 'kasir',
        salt: 'salt_kasir_cc',
        passwordHash: await CC.hashPassword('kasir123', 'salt_kasir_cc'),
        role: 'kasir',
        active: true,
        createdAt: nowISO
      },
      {
        id: 'usr_kasir2',
        name: 'Dimas Pratama',
        username: 'dimas',
        salt: 'salt_dimas_cc',
        passwordHash: await CC.hashPassword('kasir123', 'salt_dimas_cc'),
        role: 'kasir',
        active: true,
        createdAt: nowISO
      }
    ];

    // 3. Categories
    const categories = [
      { id: 'cat_coffee', name: 'Coffee' },
      { id: 'cat_noncoffee', name: 'Non-Coffee' },
      { id: 'cat_tea', name: 'Tea' },
      { id: 'cat_food', name: 'Food' }
    ];

    // 4. Ingredients (matcha, sedotan & sirup set low so alerts appear immediately!)
    const ingredients = [
      { id: 'ing_kopi', name: 'Biji Kopi Arabica', stock: 3420, minStock: 800, unit: 'gram', updatedAt: nowISO },
      { id: 'ing_freshmilk', name: 'Susu Fresh Milk', stock: 12500, minStock: 3000, unit: 'ml', updatedAt: nowISO },
      { id: 'ing_uht', name: 'Susu UHT', stock: 8000, minStock: 2000, unit: 'ml', updatedAt: nowISO },
      { id: 'ing_gulaaren', name: 'Gula Aren Cair', stock: 2400, minStock: 600, unit: 'ml', updatedAt: nowISO },
      { id: 'ing_gulapasir', name: 'Gula Pasir', stock: 4.5, minStock: 1.5, unit: 'kilogram', updatedAt: nowISO },
      { id: 'ing_cokelat', name: 'Cokelat Bubuk', stock: 1250, minStock: 350, unit: 'gram', updatedAt: nowISO },
      { id: 'ing_matcha', name: 'Matcha Powder', stock: 110, minStock: 200, unit: 'gram', updatedAt: nowISO }, // Hampir habis
      { id: 'ing_sirup', name: 'Sirup Caramel', stock: 220, minStock: 300, unit: 'ml', updatedAt: nowISO }, // Hampir habis
      { id: 'ing_esbatu', name: 'Es Batu Kristal', stock: 18500, minStock: 5000, unit: 'gram', updatedAt: nowISO },
      { id: 'ing_cup', name: 'Cup Plastik 16oz', stock: 320, minStock: 80, unit: 'pcs', updatedAt: nowISO },
      { id: 'ing_tutup', name: 'Tutup Cup', stock: 310, minStock: 80, unit: 'pcs', updatedAt: nowISO },
      { id: 'ing_sedotan', name: 'Sedotan Ramah Lingkungan', stock: 45, minStock: 80, unit: 'pcs', updatedAt: nowISO }, // Hampir habis
      { id: 'ing_teh', name: 'Daun Teh Hitam', stock: 920, minStock: 250, unit: 'gram', updatedAt: nowISO },
      { id: 'ing_roti', name: 'Croissant & Roti Artisan', stock: 26, minStock: 10, unit: 'pcs', updatedAt: nowISO }
    ];

    // 5. Products
    const products = [
      { id: 'prd_kopisusu', name: 'Es Kopi Susu Cozy', categoryId: 'cat_coffee', price: 22000, available: true, description: 'Espresso house blend, susu fresh milk & gula aren organik.', image: CC.makeProductArt('kopi-susu'), createdAt: nowISO },
      { id: 'prd_americano', name: 'Americano', categoryId: 'cat_coffee', price: 18000, available: true, description: 'Double shot espresso arabica dengan air mineral dingin/panas.', image: CC.makeProductArt('americano'), createdAt: nowISO },
      { id: 'prd_cappuccino', name: 'Cappuccino', categoryId: 'cat_coffee', price: 25000, available: true, description: 'Espresso klasik dengan steam milk dan foam lembut.', image: CC.makeProductArt('cappuccino'), createdAt: nowISO },
      { id: 'prd_caramel', name: 'Caramel Latte', categoryId: 'cat_coffee', price: 28000, available: true, description: 'Perpaduan espresso, susu creamy, dan sirup caramel manis.', image: CC.makeProductArt('caramel'), createdAt: nowISO },
      { id: 'prd_mocha', name: 'Cafe Mocha', categoryId: 'cat_coffee', price: 27000, available: true, description: 'Espresso dengan cokelat premium dan susu segar.', image: CC.makeProductArt('mocha'), createdAt: nowISO },
      { id: 'prd_matcha', name: 'Matcha Latte', categoryId: 'cat_noncoffee', price: 28000, available: true, description: 'Matcha Jepang asli berpadu dengan susu fresh milk lembut.', image: CC.makeProductArt('matcha'), createdAt: nowISO },
      { id: 'prd_choco', name: 'Signature Chocolate', categoryId: 'cat_noncoffee', price: 26000, available: true, description: 'Cokelat Belgia pekat hangat atau dingin favorit semua usia.', image: CC.makeProductArt('chocolate'), createdAt: nowISO },
      { id: 'prd_taro', name: 'Taro Cream Latte', categoryId: 'cat_noncoffee', price: 25000, available: true, description: 'Minuman talas ungu creamy yang manis dan menenangkan.', image: CC.makeProductArt('taro'), createdAt: nowISO },
      { id: 'prd_lemontea', name: 'Iced Lemon Tea', categoryId: 'cat_tea', price: 16000, available: true, description: 'Teh hitam seduh segar dengan perasan lemon asli.', image: CC.makeProductArt('lemon-tea'), createdAt: nowISO },
      { id: 'prd_peachtea', name: 'Peach Tea', categoryId: 'cat_tea', price: 18000, available: true, description: 'Teh wangi dengan cita rasa buah persik yang menyegarkan.', image: CC.makeProductArt('peach-tea'), createdAt: nowISO },
      { id: 'prd_croissant', name: 'Butter Croissant', categoryId: 'cat_food', price: 24000, available: true, description: 'Pastry renyah berlapis dengan aroma butter Prancis.', image: CC.makeProductArt('croissant'), createdAt: nowISO },
      { id: 'prd_rotibakar', name: 'Roti Bakar Cokelat Keju', categoryId: 'cat_food', price: 22000, available: true, description: 'Roti panggang hangat dengan isian cokelat dan keju.', image: CC.makeProductArt('roti-bakar'), createdAt: nowISO }
    ];

    // 6. Recipes (exact matches with user examples + complete menu integration)
    const recipes = [
      // Es Kopi Susu: 18g kopi, 100ml susu, 30ml gula aren, 1 cup (+ tutup, sedotan, es)
      { id: 'rcp_1', productId: 'prd_kopisusu', ingredientId: 'ing_kopi', amount: 18, unit: 'gram' },
      { id: 'rcp_2', productId: 'prd_kopisusu', ingredientId: 'ing_freshmilk', amount: 100, unit: 'ml' },
      { id: 'rcp_3', productId: 'prd_kopisusu', ingredientId: 'ing_gulaaren', amount: 30, unit: 'ml' },
      { id: 'rcp_4', productId: 'prd_kopisusu', ingredientId: 'ing_cup', amount: 1, unit: 'pcs' },
      { id: 'rcp_5', productId: 'prd_kopisusu', ingredientId: 'ing_tutup', amount: 1, unit: 'pcs' },
      { id: 'rcp_6', productId: 'prd_kopisusu', ingredientId: 'ing_sedotan', amount: 1, unit: 'pcs' },
      { id: 'rcp_7', productId: 'prd_kopisusu', ingredientId: 'ing_esbatu', amount: 100, unit: 'gram' },

      // Americano: 18g kopi, 1 cup
      { id: 'rcp_8', productId: 'prd_americano', ingredientId: 'ing_kopi', amount: 18, unit: 'gram' },
      { id: 'rcp_9', productId: 'prd_americano', ingredientId: 'ing_cup', amount: 1, unit: 'pcs' },
      { id: 'rcp_10', productId: 'prd_americano', ingredientId: 'ing_tutup', amount: 1, unit: 'pcs' },
      { id: 'rcp_11', productId: 'prd_americano', ingredientId: 'ing_esbatu', amount: 90, unit: 'gram' },

      // Cappuccino
      { id: 'rcp_12', productId: 'prd_cappuccino', ingredientId: 'ing_kopi', amount: 18, unit: 'gram' },
      { id: 'rcp_13', productId: 'prd_cappuccino', ingredientId: 'ing_freshmilk', amount: 120, unit: 'ml' },
      { id: 'rcp_14', productId: 'prd_cappuccino', ingredientId: 'ing_cup', amount: 1, unit: 'pcs' },

      // Caramel Latte
      { id: 'rcp_15', productId: 'prd_caramel', ingredientId: 'ing_kopi', amount: 18, unit: 'gram' },
      { id: 'rcp_16', productId: 'prd_caramel', ingredientId: 'ing_freshmilk', amount: 120, unit: 'ml' },
      { id: 'rcp_17', productId: 'prd_caramel', ingredientId: 'ing_sirup', amount: 25, unit: 'ml' },
      { id: 'rcp_18', productId: 'prd_caramel', ingredientId: 'ing_cup', amount: 1, unit: 'pcs' },
      { id: 'rcp_19', productId: 'prd_caramel', ingredientId: 'ing_tutup', amount: 1, unit: 'pcs' },
      { id: 'rcp_20', productId: 'prd_caramel', ingredientId: 'ing_sedotan', amount: 1, unit: 'pcs' },

      // Cafe Mocha
      { id: 'rcp_21', productId: 'prd_mocha', ingredientId: 'ing_kopi', amount: 18, unit: 'gram' },
      { id: 'rcp_22', productId: 'prd_mocha', ingredientId: 'ing_freshmilk', amount: 110, unit: 'ml' },
      { id: 'rcp_23', productId: 'prd_mocha', ingredientId: 'ing_cokelat', amount: 20, unit: 'gram' },
      { id: 'rcp_24', productId: 'prd_mocha', ingredientId: 'ing_cup', amount: 1, unit: 'pcs' },

      // Matcha Latte: 10g matcha, 150ml susu, 1 cup
      { id: 'rcp_25', productId: 'prd_matcha', ingredientId: 'ing_matcha', amount: 10, unit: 'gram' },
      { id: 'rcp_26', productId: 'prd_matcha', ingredientId: 'ing_freshmilk', amount: 150, unit: 'ml' },
      { id: 'rcp_27', productId: 'prd_matcha', ingredientId: 'ing_cup', amount: 1, unit: 'pcs' },
      { id: 'rcp_28', productId: 'prd_matcha', ingredientId: 'ing_tutup', amount: 1, unit: 'pcs' },
      { id: 'rcp_29', productId: 'prd_matcha', ingredientId: 'ing_esbatu', amount: 80, unit: 'gram' },

      // Signature Chocolate
      { id: 'rcp_30', productId: 'prd_choco', ingredientId: 'ing_cokelat', amount: 25, unit: 'gram' },
      { id: 'rcp_31', productId: 'prd_choco', ingredientId: 'ing_uht', amount: 150, unit: 'ml' },
      { id: 'rcp_32', productId: 'prd_choco', ingredientId: 'ing_cup', amount: 1, unit: 'pcs' },

      // Taro Cream Latte
      { id: 'rcp_33', productId: 'prd_taro', ingredientId: 'ing_uht', amount: 150, unit: 'ml' },
      { id: 'rcp_34', productId: 'prd_taro', ingredientId: 'ing_gulapasir', amount: 15, unit: 'gram' },
      { id: 'rcp_35', productId: 'prd_taro', ingredientId: 'ing_cup', amount: 1, unit: 'pcs' },

      // Iced Lemon Tea
      { id: 'rcp_36', productId: 'prd_lemontea', ingredientId: 'ing_teh', amount: 8, unit: 'gram' },
      { id: 'rcp_37', productId: 'prd_lemontea', ingredientId: 'ing_gulapasir', amount: 20, unit: 'gram' },
      { id: 'rcp_38', productId: 'prd_lemontea', ingredientId: 'ing_esbatu', amount: 100, unit: 'gram' },
      { id: 'rcp_39', productId: 'prd_lemontea', ingredientId: 'ing_cup', amount: 1, unit: 'pcs' },

      // Peach Tea
      { id: 'rcp_40', productId: 'prd_peachtea', ingredientId: 'ing_teh', amount: 8, unit: 'gram' },
      { id: 'rcp_41', productId: 'prd_peachtea', ingredientId: 'ing_sirup', amount: 20, unit: 'ml' },
      { id: 'rcp_42', productId: 'prd_peachtea', ingredientId: 'ing_esbatu', amount: 100, unit: 'gram' },
      { id: 'rcp_43', productId: 'prd_peachtea', ingredientId: 'ing_cup', amount: 1, unit: 'pcs' },

      // Food
      { id: 'rcp_44', productId: 'prd_croissant', ingredientId: 'ing_roti', amount: 1, unit: 'pcs' },
      { id: 'rcp_45', productId: 'prd_rotibakar', ingredientId: 'ing_roti', amount: 1, unit: 'pcs' },
      { id: 'rcp_46', productId: 'prd_rotibakar', ingredientId: 'ing_cokelat', amount: 15, unit: 'gram' }
    ];

    // 7. Generate Realistic Transactions & Incomes (Last 5 months + Last 14 days + Today)
    const transactions = [];
    const transactionItems = [];
    const incomes = [];
    const expenses = [];
    const cashiers = [users[1], users[2]];

    // Weighted product pool so Es Kopi Susu, Americano, Matcha Latte are best-sellers
    const weightedIds = [
      'prd_kopisusu', 'prd_kopisusu', 'prd_kopisusu', 'prd_kopisusu',
      'prd_americano', 'prd_americano', 'prd_americano',
      'prd_matcha', 'prd_matcha',
      'prd_caramel', 'prd_caramel',
      'prd_cappuccino', 'prd_cappuccino',
      'prd_choco', 'prd_mocha', 'prd_lemontea', 'prd_peachtea',
      'prd_croissant', 'prd_croissant', 'prd_rotibakar', 'prd_taro'
    ];
    const prodMap = {};
    products.forEach(p => { prodMap[p.id] = p; });

    function makeTxForDate(dateISO, seqNum, hourBase, minItem, maxItem) {
      const cashier = cashiers[Math.floor(rng() * cashiers.length)];
      const numLines = minItem + Math.floor(rng() * (maxItem - minItem + 1));
      const picked = {};
      for (let i = 0; i < numLines; i++) {
        const pid = weightedIds[Math.floor(rng() * weightedIds.length)];
        const qty = 1 + (rng() > 0.72 ? 1 : 0) + (rng() > 0.92 ? 1 : 0);
        picked[pid] = (picked[pid] || 0) + qty;
      }

      const dParts = dateISO.split('-').map(Number);
      const minute = Math.floor(rng() * 55);
      const ts = new Date(dParts[0], dParts[1] - 1, dParts[2], hourBase, minute, 12).toISOString();
      const txId = `tx_seed_${dateISO}_${seqNum}`;
      const invoiceNo = `CC-${dateISO.replace(/-/g, '')}-${String(seqNum).padStart(3, '0')}`;

      const lineItems = Object.keys(picked).map((pid, idx) => {
        const prod = prodMap[pid];
        const qty = picked[pid];
        return {
          id: `txi_seed_${dateISO}_${seqNum}_${idx}`,
          transactionId: txId,
          invoiceNo,
          date: dateISO,
          productId: pid,
          productName: prod.name,
          categoryId: prod.categoryId,
          unitPrice: prod.price,
          qty,
          subtotal: prod.price * qty
        };
      });

      const subtotal = lineItems.reduce((s, it) => s + it.subtotal, 0);
      const hasDisc = rng() > 0.85;
      const discountAmount = hasDisc ? 5000 : 0;
      const total = Math.max(0, subtotal - discountAmount);
      const method = rng() > 0.45 ? 'QRIS' : 'Tunai';
      const cashPaid = method === 'QRIS' ? total : Math.ceil(total / 50000) * 50000;
      const changeAmount = Math.max(0, cashPaid - total);
      const itemCount = lineItems.reduce((s, it) => s + it.qty, 0);
      const summary = lineItems.map(i => `${i.productName} (${i.qty}x)`).join(', ');

      transactions.push({
        id: txId,
        invoiceNo,
        date: dateISO,
        createdAt: ts,
        cashierId: cashier.id,
        cashierName: cashier.name,
        subtotal,
        discountType: 'nominal',
        discountValue: discountAmount,
        discountAmount,
        total,
        paymentMethod: method,
        cashPaid,
        changeAmount,
        itemCount,
        productSummary: summary,
        status: 'Selesai',
        note: ''
      });
      lineItems.forEach(li => transactionItems.push(li));
      incomes.push({
        id: `inc_seed_${dateISO}_${seqNum}`,
        transactionId: txId,
        invoiceNo,
        date: dateISO,
        createdAt: ts,
        productSummary: summary,
        totalQty: itemCount,
        amount: total,
        paymentMethod: method,
        cashierName: cashier.name
      });
    }

    // Generate transactions for the past 20 days + today
    const generatedDates = new Set();
    for (let d = 20; d >= 0; d--) {
      const dateISO = CC.shiftDateISO(today, -d);
      generatedDates.add(dateISO);
      const count = d === 0 ? 7 : (5 + Math.floor(rng() * 6)); // 7 transactions today!
      for (let s = 1; s <= count; s++) {
        const hour = Math.min(20, 8 + Math.floor((s / count) * 11));
        makeTxForDate(dateISO, s, hour, 1, 3);
      }
    }

    // Generate earlier transactions in previous 5 months (so monthly charts look rich & realistic!)
    for (let m = 5; m >= 1; m--) {
      const mk = CC.shiftMonthKey(curMonth, -m);
      // Fixed monthly expenses total ~Rp 6.5M, so generate realistic daily traffic (7-10 tx/day across 18 days)
      const daysSample = [1, 2, 4, 6, 7, 9, 10, 12, 13, 15, 16, 18, 19, 21, 22, 24, 26, 28];
      daysSample.forEach(day => {
        const dISO = `${mk}-${String(day).padStart(2, '0')}`;
        if (generatedDates.has(dISO)) return;
        const count = 6 + Math.floor(rng() * 5);
        for (let s = 1; s <= count; s++) {
          makeTxForDate(dISO, s, 9 + (s % 10), 2, 3);
        }
      });
    }

    // 8. Expenses (today, current month, and previous 5 months)
    const addExp = (id, title, category, amount, dateISO, note) => {
      const parts = dateISO.split('-').map(Number);
      expenses.push({
        id,
        title,
        category,
        amount,
        date: dateISO,
        createdAt: new Date(parts[0], parts[1] - 1, parts[2], 10, 15, 0).toISOString(),
        note
      });
    };

    // Today's expenses
    addExp('exp_t1', 'Beli Susu Fresh Milk 10 Liter', 'Pembelian bahan baku', 210000, today, 'Pengiriman supplier susu pagi');
    addExp('exp_t2', 'Beli Es Batu Kristal 2 Pack', 'Pembelian bahan baku', 35000, today, 'Kebutuhan operasional kasir');

    // Earlier this month & past 20 days
    for (let d = 18; d >= 2; d -= 3) {
      const dateISO = CC.shiftDateISO(today, -d);
      addExp(`exp_r_${d}`, 'Restok Bahan Baku Kopi & Cup', 'Pembelian bahan baku', 180000 + Math.floor(rng() * 140000), dateISO, 'Pembelian berkala mingguan');
    }
    const thisMonthStart = `${curMonth}-01`;
    if (thisMonthStart <= today) {
      addExp('exp_cur_sewa', 'Sewa Tempat Outlet Bulan Ini', 'Sewa tempat', 1800000, thisMonthStart, 'Kontrak ruko Cozy Coffee');
      addExp('exp_cur_listrik', 'Tagihan Listrik & Air PDAM', 'Listrik dan air', 420000, CC.shiftDateISO(today, -Math.min(5, Math.max(1, parseInt(today.slice(8, 10), 10) - 1))), 'Pembayaran rutin bulanan');
      addExp('exp_cur_gaji', 'Uang Makan & Bonus Barista', 'Gaji karyawan', 950000, CC.shiftDateISO(today, -Math.min(2, Math.max(0, parseInt(today.slice(8, 10), 10) - 1))), 'Insentif shift barista');
    }

    // Past 5 months fixed & variable expenses
    for (let m = 5; m >= 1; m--) {
      const mk = CC.shiftMonthKey(curMonth, -m);
      addExp(`exp_m_${m}_sewa`, `Sewa Tempat ${CC.getMonthLabelID(mk)}`, 'Sewa tempat', 1800000, `${mk}-01`, 'Sewa outlet bulanan');
      addExp(`exp_m_${m}_gaji`, `Gaji Karyawan ${CC.getMonthLabelID(mk)}`, 'Gaji karyawan', 2400000, `${mk}-25`, 'Gaji 2 barista full-time');
      addExp(`exp_m_${m}_listrik`, `Listrik & Air ${CC.getMonthLabelID(mk)}`, 'Listrik dan air', 380000 + Math.floor(rng() * 90000), `${mk}-10`, 'Tagihan utilitas outlet');
      addExp(`exp_m_${m}_bahan`, `Restok Bahan Baku ${CC.getMonthLabelID(mk)}`, 'Pembelian bahan baku', 1250000 + Math.floor(rng() * 350000), `${mk}-08`, 'Biji kopi, susu, sirup, kemasan');
      addExp(`exp_m_${m}_alat`, `Kalibrasi & Service Mesin Espresso`, 'Perawatan peralatan', 180000 + Math.floor(rng() * 120000), `${mk}-16`, 'Backflush & ganti seal grouphead');
      addExp(`exp_m_${m}_ops`, `Biaya Kebersihan & Internet WiFi`, 'Biaya operasional lainnya', 290000, `${mk}-19`, 'Paket WiFi pelanggan & sabun');
    }

    // 9. Stock Movements (realistic recent log)
    const stockMovements = [
      { id: 'mov_1', ingredientId: 'ing_kopi', ingredientName: 'Biji Kopi Arabica', type: 'masuk', source: 'manual', qty: 4000, unit: 'gram', stockBefore: 200, stockAfter: 4200, date: CC.shiftDateISO(today, -6), createdAt: new Date(Date.now() - 6 * 86400000).toISOString(), referenceNo: 'RESTOK', userName: 'Budi Santoso', note: 'Roastery lokal batch Desember' },
      { id: 'mov_2', ingredientId: 'ing_freshmilk', ingredientName: 'Susu Fresh Milk', type: 'masuk', source: 'manual', qty: 10000, unit: 'ml', stockBefore: 4000, stockAfter: 14000, date: today, createdAt: new Date(Date.now() - 5 * 3600000).toISOString(), referenceNo: 'RESTOK', userName: 'Budi Santoso', note: 'Pengiriman susu pagi' },
      { id: 'mov_3', ingredientId: 'ing_kopi', ingredientName: 'Biji Kopi Arabica', type: 'keluar', source: 'penjualan', qty: 180, unit: 'gram', stockBefore: 3600, stockAfter: 3420, date: today, createdAt: new Date(Date.now() - 2 * 3600000).toISOString(), referenceNo: 'POS-BATCH', userName: 'Rani Wijaya', note: 'Akumulasi penjualan kopi hari ini' },
      { id: 'mov_4', ingredientId: 'ing_matcha', ingredientName: 'Matcha Powder', type: 'keluar', source: 'penjualan', qty: 90, unit: 'gram', stockBefore: 200, stockAfter: 110, date: today, createdAt: new Date(Date.now() - 3600000).toISOString(), referenceNo: 'POS-BATCH', userName: 'Rani Wijaya', note: 'Pemakaian Matcha Latte' },
      { id: 'mov_5', ingredientId: 'ing_sedotan', ingredientName: 'Sedotan Ramah Lingkungan', type: 'keluar', source: 'penjualan', qty: 35, unit: 'pcs', stockBefore: 80, stockAfter: 45, date: CC.shiftDateISO(today, -1), createdAt: new Date(Date.now() - 86400000).toISOString(), referenceNo: 'POS-BATCH', userName: 'Dimas Pratama', note: 'Pemakaian minuman dingin' },
      { id: 'mov_6', ingredientId: 'ing_esbatu', ingredientName: 'Es Batu Kristal', type: 'masuk', source: 'manual', qty: 10000, unit: 'gram', stockBefore: 8500, stockAfter: 18500, date: today, createdAt: new Date(Date.now() - 4 * 3600000).toISOString(), referenceNo: 'RESTOK', userName: 'Budi Santoso', note: 'Pengiriman es batu 2 pack' }
    ];

    // Save everything cleanly
    await Promise.all([
      CC.DB.bulkPut('users', users),
      CC.DB.bulkPut('categories', categories),
      CC.DB.bulkPut('products', products),
      CC.DB.bulkPut('ingredients', ingredients),
      CC.DB.bulkPut('recipes', recipes),
      CC.DB.bulkPut('transactions', transactions),
      CC.DB.bulkPut('transaction_items', transactionItems),
      CC.DB.bulkPut('incomes', incomes),
      CC.DB.bulkPut('expenses', expenses),
      CC.DB.bulkPut('stock_movements', stockMovements)
    ]);

    return true;
  }

  CC.Seed = { seedIfEmpty, EXPENSE_CATEGORIES };
})(window.CC);
