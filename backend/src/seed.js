'use strict';
const bcrypt = require('bcryptjs');
const { pool, withTransaction } = require('./db');

function toISODate(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function shiftDate(iso, delta) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return toISODate(dt);
}

async function seedIfNeeded() {
  const existing = await pool.query('SELECT COUNT(*)::int AS cnt FROM users');
  if (existing.rows[0].cnt > 0) {
    console.log('[SEED] Database sudah berisi pengguna, melewati seed awal.');
    return false;
  }

  const today = toISODate(new Date());
  const nowISO = new Date().toISOString();

  await withTransaction(async (client) => {
    // 1. Settings
    const settings = [
      ['storeName', 'Cozy Coffee'],
      ['tagline', 'Kopi Hangat, Hari Lebih Nikmat'],
      ['address', 'Jl. Dago Pakar No. 24, Bandung'],
      ['phone', '0812-3456-7890'],
      ['receiptFooter', 'Terima kasih atas kunjungan Anda!'],
      ['qrisLabel', 'NMID: ID1026123456789']
    ];
    for (const [k, v] of settings) {
      await client.query(
        'INSERT INTO settings(key, value) VALUES($1,$2) ON CONFLICT (key) DO NOTHING',
        [k, v]
      );
    }

    // 2. Users (bcrypt hashed passwords)
    const adminHash = await bcrypt.hash('admin123', 10);
    const kasirHash = await bcrypt.hash('kasir123', 10);
    const users = [
      ['usr_admin', 'Budi Santoso', 'admin', adminHash, 'admin'],
      ['usr_kasir1', 'Rani Wijaya', 'kasir', kasirHash, 'kasir'],
      ['usr_kasir2', 'Dimas Pratama', 'dimas', kasirHash, 'kasir']
    ];
    for (const u of users) {
      await client.query(
        'INSERT INTO users(id,name,username,password_hash,role,active) VALUES($1,$2,$3,$4,$5,TRUE) ON CONFLICT (id) DO NOTHING',
        u
      );
    }

    // 3. Categories
    const categories = [
      ['cat_coffee', 'Coffee'],
      ['cat_noncoffee', 'Non-Coffee'],
      ['cat_tea', 'Tea'],
      ['cat_food', 'Food']
    ];
    for (const c of categories) {
      await client.query('INSERT INTO categories(id,name) VALUES($1,$2) ON CONFLICT (id) DO NOTHING', c);
    }

    // 4. Ingredients
    const ingredients = [
      ['ing_kopi', 'Biji Kopi Arabica', 3420, 800, 'gram'],
      ['ing_freshmilk', 'Susu Fresh Milk', 12500, 3000, 'ml'],
      ['ing_uht', 'Susu UHT', 8000, 2000, 'ml'],
      ['ing_gulaaren', 'Gula Aren Cair', 2400, 600, 'ml'],
      ['ing_gulapasir', 'Gula Pasir', 4.5, 1.5, 'kilogram'],
      ['ing_cokelat', 'Cokelat Bubuk', 1250, 350, 'gram'],
      ['ing_matcha', 'Matcha Powder', 110, 200, 'gram'],
      ['ing_sirup', 'Sirup Caramel', 220, 300, 'ml'],
      ['ing_esbatu', 'Es Batu Kristal', 18500, 5000, 'gram'],
      ['ing_cup', 'Cup Plastik 16oz', 320, 80, 'pcs'],
      ['ing_tutup', 'Tutup Cup', 310, 80, 'pcs'],
      ['ing_sedotan', 'Sedotan Ramah Lingkungan', 45, 80, 'pcs'],
      ['ing_teh', 'Daun Teh Hitam', 920, 250, 'gram'],
      ['ing_roti', 'Croissant & Roti Artisan', 26, 10, 'pcs']
    ];
    for (const i of ingredients) {
      await client.query(
        'INSERT INTO ingredients(id,name,stock,min_stock,unit,updated_at) VALUES($1,$2,$3,$4,$5,NOW()) ON CONFLICT (id) DO NOTHING',
        i
      );
    }

    // 5. Products
    const products = [
      ['prd_kopisusu', 'Es Kopi Susu Cozy', 'cat_coffee', 22000, 'Espresso house blend, susu fresh milk & gula aren organik.'],
      ['prd_americano', 'Americano', 'cat_coffee', 18000, 'Double shot espresso arabica dengan air mineral dingin/panas.'],
      ['prd_cappuccino', 'Cappuccino', 'cat_coffee', 25000, 'Espresso klasik dengan steam milk dan foam lembut.'],
      ['prd_caramel', 'Caramel Latte', 'cat_coffee', 28000, 'Perpaduan espresso, susu creamy, dan sirup caramel manis.'],
      ['prd_mocha', 'Cafe Mocha', 'cat_coffee', 27000, 'Espresso dengan cokelat premium dan susu segar.'],
      ['prd_matcha', 'Matcha Latte', 'cat_noncoffee', 28000, 'Matcha Jepang asli berpadu dengan susu fresh milk lembut.'],
      ['prd_choco', 'Signature Chocolate', 'cat_noncoffee', 26000, 'Cokelat Belgia pekat hangat atau dingin favorit semua usia.'],
      ['prd_taro', 'Taro Cream Latte', 'cat_noncoffee', 25000, 'Minuman talas ungu creamy yang manis dan menenangkan.'],
      ['prd_lemontea', 'Iced Lemon Tea', 'cat_tea', 16000, 'Teh hitam seduh segar dengan perasan lemon asli.'],
      ['prd_peachtea', 'Peach Tea', 'cat_tea', 18000, 'Teh wangi dengan cita rasa buah persik yang menyegarkan.'],
      ['prd_croissant', 'Butter Croissant', 'cat_food', 24000, 'Pastry renyah berlapis dengan aroma butter Prancis.'],
      ['prd_rotibakar', 'Roti Bakar Cokelat Keju', 'cat_food', 22000, 'Roti panggang hangat dengan isian cokelat dan keju.']
    ];
    for (const p of products) {
      await client.query(
        'INSERT INTO products(id,name,category_id,price,available,description,image) VALUES($1,$2,$3,$4,TRUE,$5,$6) ON CONFLICT (id) DO NOTHING',
        [...p, '']
      );
    }

    // 6. Recipes
    const recipes = [
      ['rcp_1', 'prd_kopisusu', 'ing_kopi', 18, 'gram'],
      ['rcp_2', 'prd_kopisusu', 'ing_freshmilk', 100, 'ml'],
      ['rcp_3', 'prd_kopisusu', 'ing_gulaaren', 30, 'ml'],
      ['rcp_4', 'prd_kopisusu', 'ing_cup', 1, 'pcs'],
      ['rcp_5', 'prd_kopisusu', 'ing_tutup', 1, 'pcs'],
      ['rcp_6', 'prd_kopisusu', 'ing_sedotan', 1, 'pcs'],
      ['rcp_7', 'prd_kopisusu', 'ing_esbatu', 100, 'gram'],
      ['rcp_8', 'prd_americano', 'ing_kopi', 18, 'gram'],
      ['rcp_9', 'prd_americano', 'ing_cup', 1, 'pcs'],
      ['rcp_10', 'prd_americano', 'ing_tutup', 1, 'pcs'],
      ['rcp_11', 'prd_americano', 'ing_esbatu', 90, 'gram'],
      ['rcp_12', 'prd_matcha', 'ing_matcha', 10, 'gram'],
      ['rcp_13', 'prd_matcha', 'ing_freshmilk', 150, 'ml'],
      ['rcp_14', 'prd_matcha', 'ing_cup', 1, 'pcs'],
      ['rcp_15', 'prd_matcha', 'ing_tutup', 1, 'pcs'],
      ['rcp_16', 'prd_cappuccino', 'ing_kopi', 18, 'gram'],
      ['rcp_17', 'prd_cappuccino', 'ing_freshmilk', 120, 'ml'],
      ['rcp_18', 'prd_cappuccino', 'ing_cup', 1, 'pcs'],
      ['rcp_19', 'prd_caramel', 'ing_kopi', 18, 'gram'],
      ['rcp_20', 'prd_caramel', 'ing_freshmilk', 120, 'ml'],
      ['rcp_21', 'prd_caramel', 'ing_sirup', 25, 'ml'],
      ['rcp_22', 'prd_caramel', 'ing_cup', 1, 'pcs'],
      ['rcp_23', 'prd_croissant', 'ing_roti', 1, 'pcs'],
      ['rcp_24', 'prd_rotibakar', 'ing_roti', 1, 'pcs'],
      ['rcp_25', 'prd_rotibakar', 'ing_cokelat', 15, 'gram']
    ];
    for (const r of recipes) {
      await client.query(
        'INSERT INTO recipes(id,product_id,ingredient_id,amount,unit) VALUES($1,$2,$3,$4,$5) ON CONFLICT (id) DO NOTHING',
        r
      );
    }

    // 7. Sample transactions & expenses for today + yesterday so dashboard immediately shows live numbers
    const sampleTxs = [
      { id: 'tx_s1', inv: `CC-${today.replace(/-/g, '')}-001`, date: today, items: [['prd_kopisusu', 'Es Kopi Susu Cozy', 'cat_coffee', 22000, 2], ['prd_croissant', 'Butter Croissant', 'cat_food', 24000, 1]], method: 'QRIS' },
      { id: 'tx_s2', inv: `CC-${today.replace(/-/g, '')}-002`, date: today, items: [['prd_americano', 'Americano', 'cat_coffee', 18000, 2], ['prd_matcha', 'Matcha Latte', 'cat_noncoffee', 28000, 1]], method: 'Tunai' },
      { id: 'tx_s3', inv: `CC-${shiftDate(today, -1).replace(/-/g, '')}-001`, date: shiftDate(today, -1), items: [['prd_caramel', 'Caramel Latte', 'cat_coffee', 28000, 3]], method: 'QRIS' }
    ];
    for (const st of sampleTxs) {
      const subtotal = st.items.reduce((s, it) => s + it[3] * it[4], 0);
      const itemCount = st.items.reduce((s, it) => s + it[4], 0);
      const summary = st.items.map(it => `${it[1]} (${it[4]}x)`).join(', ');
      await client.query(
        `INSERT INTO transactions(id,invoice_no,date,created_at,cashier_id,cashier_name,subtotal,discount_type,discount_value,discount_amount,total,payment_method,cash_paid,change_amount,item_count,product_summary,status)
         VALUES($1,$2,$3,$4,'usr_kasir1','Rani Wijaya',$5,'nominal',0,0,$5,$6,$5,0,$7,$8,'Selesai') ON CONFLICT (id) DO NOTHING`,
        [st.id, st.inv, st.date, nowISO, subtotal, st.method, itemCount, summary]
      );
      for (let i = 0; i < st.items.length; i++) {
        const it = st.items[i];
        await client.query(
          `INSERT INTO transaction_items(id,transaction_id,invoice_no,date,product_id,product_name,category_id,unit_price,qty,subtotal)
           VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id) DO NOTHING`,
          [`txi_${st.id}_${i}`, st.id, st.inv, st.date, it[0], it[1], it[2], it[3], it[4], it[3] * it[4]]
        );
      }
      await client.query(
        `INSERT INTO incomes(id,transaction_id,invoice_no,date,created_at,product_summary,total_qty,amount,payment_method,cashier_name)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'Rani Wijaya') ON CONFLICT (id) DO NOTHING`,
        [`inc_${st.id}`, st.id, st.inv, st.date, nowISO, summary, itemCount, subtotal, st.method]
      );
    }

    await client.query(
      `INSERT INTO expenses(id,title,category,amount,date,note)
       VALUES('exp_s1','Beli Susu Fresh Milk 5 Liter','Pembelian bahan baku',115000,$1,'Pengiriman supplier pagi') ON CONFLICT (id) DO NOTHING`,
      [today]
    );
  });

  console.log('[SEED] Data awal Cozy Coffee berhasil dibuat (admin/admin123, kasir/kasir123).');
  return true;
}

if (require.main === module) {
  seedIfNeeded()
    .then(() => pool.end())
    .catch((err) => {
      console.error('[SEED] Gagal:', err);
      process.exit(1);
    });
}

module.exports = { seedIfNeeded };
