'use strict';
require('dotenv').config();
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { pool, withTransaction } = require('./db');
const { migrate } = require('./migrate');
const { seedIfNeeded } = require('./seed');
const { attachRealtime, broadcast } = require('./realtime');

const PORT = Number(process.env.PORT) || 8080;
const JWT_SECRET = process.env.JWT_SECRET || 'dev_only_change_this_secret_min_32_chars';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '12h';

const allowedOrigins = (process.env.CORS_ORIGIN || '*')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error('Origin tidak diizinkan oleh CORS'));
  },
  credentials: true
}));
app.use(express.json({ limit: '6mb' }));

// Global rate limit & stricter login rate limit
app.use('/api/', rateLimit({ windowMs: 60 * 1000, max: 240, standardHeaders: true, legacyHeaders: false }));
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: { error: 'Terlalu banyak percobaan login. Coba lagi nanti.' } });

// Helpers
const uid = (p) => `${p}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
const todayISO = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const toDateStr = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v || '').slice(0, 10));

const UNIT_FACTOR = {
  gram: ['w', 1], kilogram: ['w', 1000],
  ml: ['v', 1], liter: ['v', 1000],
  pcs: ['c', 1]
};
function convertUnit(amt, from, to) {
  const f = UNIT_FACTOR[from] || UNIT_FACTOR.pcs;
  const t = UNIT_FACTOR[to] || UNIT_FACTOR.pcs;
  if (f[0] !== t[0]) return Number(amt) || 0;
  return ((Number(amt) || 0) * f[1]) / t[1];
}

// Row mappers (PostgreSQL snake_case -> Frontend camelCase)
const mapUser = (r) => ({ id: r.id, name: r.name, username: r.username, role: r.role, active: r.active, createdAt: r.created_at });
const mapCat = (r) => ({ id: r.id, name: r.name });
const mapProduct = (r) => ({ id: r.id, name: r.name, categoryId: r.category_id, price: Number(r.price), available: r.available, description: r.description || '', image: r.image || '', createdAt: r.created_at });
const mapIng = (r) => ({ id: r.id, name: r.name, stock: Number(r.stock), minStock: Number(r.min_stock), unit: r.unit, updatedAt: r.updated_at });
const mapRecipe = (r) => ({ id: r.id, productId: r.product_id, ingredientId: r.ingredient_id, amount: Number(r.amount), unit: r.unit });
const mapMov = (r) => ({ id: r.id, ingredientId: r.ingredient_id, ingredientName: r.ingredient_name, type: r.type, source: r.source, qty: Number(r.qty), unit: r.unit, stockBefore: Number(r.stock_before), stockAfter: Number(r.stock_after), date: toDateStr(r.date), createdAt: r.created_at, referenceNo: r.reference_no, userName: r.user_name, note: r.note });
const mapTx = (r) => ({ id: r.id, invoiceNo: r.invoice_no, date: toDateStr(r.date), createdAt: r.created_at, cashierId: r.cashier_id, cashierName: r.cashier_name, subtotal: Number(r.subtotal), discountType: r.discount_type, discountValue: Number(r.discount_value), discountAmount: Number(r.discount_amount), total: Number(r.total), paymentMethod: r.payment_method, cashPaid: Number(r.cash_paid), changeAmount: Number(r.change_amount), itemCount: Number(r.item_count), productSummary: r.product_summary, status: r.status, note: r.note });
const mapTxItem = (r) => ({ id: r.id, transactionId: r.transaction_id, invoiceNo: r.invoice_no, date: toDateStr(r.date), productId: r.product_id, productName: r.product_name, categoryId: r.category_id, unitPrice: Number(r.unit_price), qty: Number(r.qty), subtotal: Number(r.subtotal) });
const mapIncome = (r) => ({ id: r.id, transactionId: r.transaction_id, invoiceNo: r.invoice_no, date: toDateStr(r.date), createdAt: r.created_at, productSummary: r.product_summary, totalQty: Number(r.total_qty), amount: Number(r.amount), paymentMethod: r.payment_method, cashierName: r.cashier_name });
const mapExpense = (r) => ({ id: r.id, title: r.title, category: r.category, amount: Number(r.amount), date: toDateStr(r.date), createdAt: r.created_at, note: r.note });
const mapSync = (r) => ({ id: r.id, action: r.action, scope: r.scope, fileName: r.file_name, recordCount: Number(r.record_count), status: r.status, userName: r.user_name, note: r.note, date: toDateStr(r.date), createdAt: r.created_at });

// Auth & RBAC Middleware
function requireAuth(req, res, next) {
  const hdr = req.headers.authorization || '';
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Sesi login diperlukan.' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Sesi login sudah berakhir atau tidak valid.' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Akses ditolak. Fitur ini khusus Admin.' });
  }
  next();
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ---------------- HEALTH CHECK ----------------
app.get('/api/health', wrap(async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ ok: true, status: 'online', ts: new Date().toISOString() });
}));

// ---------------- AUTH ----------------
app.post('/api/auth/login', loginLimiter, wrap(async (req, res) => {
  const parsed = z.object({
    username: z.string().min(1),
    password: z.string().min(1)
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Username dan password wajib diisi.' });

  const { username, password } = parsed.data;
  const r = await pool.query('SELECT * FROM users WHERE LOWER(username) = LOWER($1)', [username.trim()]);
  const user = r.rows[0];
  if (!user) return res.status(401).json({ error: 'Username tidak ditemukan.' });
  if (!user.active) return res.status(403).json({ error: 'Akun ini sedang dinonaktifkan oleh Admin.' });

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'Password salah.' });

  const safeUser = mapUser(user);
  const token = jwt.sign(
    { id: safeUser.id, username: safeUser.username, name: safeUser.name, role: safeUser.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
  res.json({ token, user: safeUser });
}));

app.get('/api/auth/me', requireAuth, wrap(async (req, res) => {
  const r = await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
  if (!r.rows[0] || !r.rows[0].active) return res.status(401).json({ error: 'Akun tidak aktif.' });
  res.json({ user: mapUser(r.rows[0]) });
}));

// ---------------- READ STORE (RBAC-aware) ----------------
const TABLE_READERS = {
  categories: async () => (await pool.query('SELECT * FROM categories ORDER BY name')).rows.map(mapCat),
  products: async () => (await pool.query('SELECT * FROM products ORDER BY name')).rows.map(mapProduct),
  ingredients: async () => (await pool.query('SELECT * FROM ingredients ORDER BY name')).rows.map(mapIng),
  recipes: async () => (await pool.query('SELECT * FROM recipes')).rows.map(mapRecipe),
  stock_movements: async () => (await pool.query('SELECT * FROM stock_movements ORDER BY created_at DESC LIMIT 1000')).rows.map(mapMov),
  transactions: async (user) => {
    if (user.role === 'admin') {
      return (await pool.query('SELECT * FROM transactions ORDER BY created_at DESC LIMIT 2000')).rows.map(mapTx);
    }
    return (await pool.query('SELECT * FROM transactions WHERE cashier_id = $1 ORDER BY created_at DESC LIMIT 500', [user.id])).rows.map(mapTx);
  },
  transaction_items: async (user) => {
    if (user.role === 'admin') {
      return (await pool.query('SELECT * FROM transaction_items ORDER BY date DESC LIMIT 5000')).rows.map(mapTxItem);
    }
    return (await pool.query(
      'SELECT ti.* FROM transaction_items ti JOIN transactions t ON t.id = ti.transaction_id WHERE t.cashier_id = $1 ORDER BY ti.date DESC LIMIT 2000',
      [user.id]
    )).rows.map(mapTxItem);
  },
  incomes: async () => (await pool.query('SELECT * FROM incomes ORDER BY created_at DESC LIMIT 2000')).rows.map(mapIncome),
  expenses: async () => (await pool.query('SELECT * FROM expenses ORDER BY date DESC, created_at DESC LIMIT 2000')).rows.map(mapExpense),
  sync_logs: async () => (await pool.query('SELECT * FROM sync_logs ORDER BY created_at DESC LIMIT 500')).rows.map(mapSync),
  users: async () => (await pool.query('SELECT * FROM users ORDER BY created_at ASC')).rows.map(mapUser),
  settings: async () => {
    const rows = (await pool.query('SELECT key, value FROM settings')).rows;
    const obj = {};
    rows.forEach(r => { obj[r.key] = r.value; });
    return obj;
  }
};

const ADMIN_ONLY_READ = new Set(['incomes', 'expenses', 'stock_movements', 'sync_logs', 'users']);

app.get('/api/store/:name', requireAuth, wrap(async (req, res) => {
  const { name } = req.params;
  if (!TABLE_READERS[name]) return res.status(404).json({ error: 'Tabel tidak ditemukan.' });
  if (ADMIN_ONLY_READ.has(name) && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Akses ditolak.' });
  }
  const data = await TABLE_READERS[name](req.user);
  res.json({ data });
}));

// ---------------- ATOMIC SALE (Idempotent + Row-Locked Stock Deduction) ----------------
const saleSchema = z.object({
  clientRequestId: z.string().min(6).max(100),
  items: z.array(z.object({ productId: z.string().min(1), qty: z.number().int().positive() })).min(1),
  discountType: z.enum(['nominal', 'percent']).default('nominal'),
  discountValue: z.number().min(0).default(0),
  paymentMethod: z.enum(['Tunai', 'QRIS']),
  cashPaid: z.number().min(0).default(0),
  note: z.string().max(400).optional().default('')
});

app.post('/api/sales', requireAuth, wrap(async (req, res) => {
  const parsed = saleSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Data transaksi tidak valid.' });
  const body = parsed.data;

  const result = await withTransaction(async (client) => {
    // 1. Idempotency check (mencegah transaksi ganda saat retry koneksi!)
    const dup = await client.query('SELECT * FROM transactions WHERE client_request_id = $1', [body.clientRequestId]);
    if (dup.rows[0]) {
      const exItems = await client.query('SELECT * FROM transaction_items WHERE transaction_id = $1', [dup.rows[0].id]);
      return { transaction: mapTx(dup.rows[0]), items: exItems.rows.map(mapTxItem), deduplicated: true };
    }

    // 2. Load products strictly from DB (never trust client price!)
    const prodIds = body.items.map(i => i.productId);
    const prodRows = await client.query('SELECT * FROM products WHERE id = ANY($1::text[])', [prodIds]);
    const prodMap = {};
    prodRows.rows.forEach(p => { prodMap[p.id] = p; });

    const cleanItems = body.items.map(ci => {
      const p = prodMap[ci.productId];
      if (!p) throw Object.assign(new Error('Produk tidak ditemukan.'), { status: 400 });
      if (!p.available) throw Object.assign(new Error(`Produk "${p.name}" sedang tidak tersedia.`), { status: 400 });
      const price = Number(p.price);
      return { productId: p.id, productName: p.name, categoryId: p.category_id, unitPrice: price, qty: ci.qty, subtotal: price * ci.qty };
    });

    // 3. Load recipes & LOCK required ingredients (FOR UPDATE) to prevent multi-cashier race conditions
    const rcpRows = await client.query('SELECT * FROM recipes WHERE product_id = ANY($1::text[])', [prodIds]);
    const ingIds = [...new Set(rcpRows.rows.map(r => r.ingredient_id))];
    const ingMap = {};
    if (ingIds.length) {
      const lockedIngs = await client.query('SELECT * FROM ingredients WHERE id = ANY($1::text[]) ORDER BY id FOR UPDATE', [ingIds]);
      lockedIngs.rows.forEach(i => { ingMap[i.id] = i; });
    }

    const usageMap = {};
    cleanItems.forEach(ci => {
      rcpRows.rows.filter(r => r.product_id === ci.productId).forEach(r => {
        const ing = ingMap[r.ingredient_id];
        if (!ing) return;
        const need = convertUnit(Number(r.amount) * ci.qty, r.unit, ing.unit);
        usageMap[ing.id] = (usageMap[ing.id] || 0) + need;
      });
    });

    const shortages = [];
    Object.entries(usageMap).forEach(([id, need]) => {
      const avail = Number(ingMap[id].stock);
      if (need > avail + 1e-6) {
        shortages.push(`${ingMap[id].name} (butuh ${need.toFixed(1)} ${ingMap[id].unit}, sisa ${avail.toFixed(1)} ${ingMap[id].unit})`);
      }
    });
    if (shortages.length) {
      throw Object.assign(new Error('Stok bahan baku tidak mencukupi: ' + shortages.join(', ')), { status: 409 });
    }

    // 4. Totals
    const subtotal = cleanItems.reduce((s, i) => s + i.subtotal, 0);
    const discountAmount = body.discountType === 'percent'
      ? Math.round(subtotal * Math.min(100, body.discountValue) / 100)
      : Math.min(subtotal, Math.round(body.discountValue));
    const total = Math.max(0, subtotal - discountAmount);
    const paid = body.paymentMethod === 'QRIS' ? total : Math.round(body.cashPaid);
    if (body.paymentMethod === 'Tunai' && paid < total) {
      throw Object.assign(new Error('Nominal uang pelanggan kurang dari total pembayaran.'), { status: 400 });
    }
    const changeAmount = Math.max(0, paid - total);

    // 5. Generate sequential invoice number safely
    const date = todayISO();
    const prefix = `CC-${date.replace(/-/g, '')}-`;
    const seqRes = await client.query(
      'SELECT COUNT(*)::int AS cnt FROM transactions WHERE date = $1',
      [date]
    );
    const invoiceNo = `${prefix}${String(seqRes.rows[0].cnt + 1).padStart(3, '0')}`;
    const txId = uid('tx');
    const itemCount = cleanItems.reduce((s, i) => s + i.qty, 0);
    const summary = cleanItems.map(i => `${i.productName} (${i.qty}x)`).join(', ');

    const txIns = await client.query(
      `INSERT INTO transactions(id,invoice_no,client_request_id,date,cashier_id,cashier_name,subtotal,discount_type,discount_value,discount_amount,total,payment_method,cash_paid,change_amount,item_count,product_summary,status,note)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'Selesai',$17) RETURNING *`,
      [txId, invoiceNo, body.clientRequestId, date, req.user.id, req.user.name, subtotal, body.discountType, body.discountValue, discountAmount, total, body.paymentMethod, paid, changeAmount, itemCount, summary, body.note || '']
    );

    const savedItems = [];
    for (const ci of cleanItems) {
      const tiRes = await client.query(
        `INSERT INTO transaction_items(id,transaction_id,invoice_no,date,product_id,product_name,category_id,unit_price,qty,subtotal)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
        [uid('txi'), txId, invoiceNo, date, ci.productId, ci.productName, ci.categoryId, ci.unitPrice, ci.qty, ci.subtotal]
      );
      savedItems.push(mapTxItem(tiRes.rows[0]));
    }

    await client.query(
      `INSERT INTO incomes(id,transaction_id,invoice_no,date,product_summary,total_qty,amount,payment_method,cashier_name)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [uid('inc'), txId, invoiceNo, date, summary, itemCount, total, body.paymentMethod, req.user.name]
    );

    // 6. Deduct locked ingredients & write stock movement logs
    for (const [id, need] of Object.entries(usageMap)) {
      const ing = ingMap[id];
      const before = Number(ing.stock);
      const after = Math.max(0, Number((before - need).toFixed(3)));
      await client.query('UPDATE ingredients SET stock = $1, updated_at = NOW() WHERE id = $2', [after, id]);
      await client.query(
        `INSERT INTO stock_movements(id,ingredient_id,ingredient_name,type,source,qty,unit,stock_before,stock_after,date,reference_no,user_name,note)
         VALUES($1,$2,$3,'keluar','penjualan',$4,$5,$6,$7,$8,$9,$10,$11)`,
        [uid('mov'), id, ing.name, Number(need.toFixed(3)), ing.unit, before, after, date, invoiceNo, req.user.name, `Penjualan ${invoiceNo}`]
      );
    }

    return { transaction: mapTx(txIns.rows[0]), items: savedItems, deduplicated: false };
  });

  if (!result.deduplicated) {
    broadcast({ scope: 'sale', actorId: req.user.id });
  }
  res.status(result.deduplicated ? 200 : 201).json(result);
}));

// ---------------- VOID TRANSACTION (ADMIN) ----------------
app.delete('/api/transactions/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  await withTransaction(async (client) => {
    const txRes = await client.query('SELECT * FROM transactions WHERE id = $1', [req.params.id]);
    if (!txRes.rows[0]) throw Object.assign(new Error('Transaksi tidak ditemukan.'), { status: 404 });
    const txRow = txRes.rows[0];
    const items = (await client.query('SELECT * FROM transaction_items WHERE transaction_id = $1', [txRow.id])).rows;
    const prodIds = [...new Set(items.map(i => i.product_id).filter(Boolean))];

    if (prodIds.length) {
      const rcps = (await client.query('SELECT * FROM recipes WHERE product_id = ANY($1::text[])', [prodIds])).rows;
      const ingIds = [...new Set(rcps.map(r => r.ingredient_id))];
      if (ingIds.length) {
        const ings = (await client.query('SELECT * FROM ingredients WHERE id = ANY($1::text[]) FOR UPDATE', [ingIds])).rows;
        const ingMap = {};
        ings.forEach(i => { ingMap[i.id] = i; });
        const restore = {};
        items.forEach(it => {
          rcps.filter(r => r.product_id === it.product_id).forEach(r => {
            const ing = ingMap[r.ingredient_id];
            if (!ing) return;
            restore[ing.id] = (restore[ing.id] || 0) + convertUnit(Number(r.amount) * Number(it.qty), r.unit, ing.unit);
          });
        });
        const today = todayISO();
        for (const [id, delta] of Object.entries(restore)) {
          const ing = ingMap[id];
          const before = Number(ing.stock);
          const after = Number((before + delta).toFixed(3));
          await client.query('UPDATE ingredients SET stock = $1, updated_at = NOW() WHERE id = $2', [after, id]);
          await client.query(
            `INSERT INTO stock_movements(id,ingredient_id,ingredient_name,type,source,qty,unit,stock_before,stock_after,date,reference_no,user_name,note)
             VALUES($1,$2,$3,'masuk','pembatalan',$4,$5,$6,$7,$8,$9,$10,$11)`,
            [uid('mov'), id, ing.name, Number(delta.toFixed(3)), ing.unit, before, after, today, txRow.invoice_no, req.user.name, `Pengembalian stok pembatalan ${txRow.invoice_no}`]
          );
        }
      }
    }
    await client.query('DELETE FROM transactions WHERE id = $1', [txRow.id]);
  });
  broadcast({ scope: 'sale', actorId: req.user.id });
  res.json({ ok: true });
}));

// ---------------- STOCK ADJUSTMENT (ADMIN, LOCKED) ----------------
app.post('/api/stock/adjust', requireAuth, requireAdmin, wrap(async (req, res) => {
  const { ingredientId, qty, mode, note = '', date, recordExpense = false, expenseAmount = 0 } = req.body;
  const amount = Number(qty);
  if (!ingredientId || !isFinite(amount) || amount <= 0 || !['masuk', 'keluar'].includes(mode)) {
    return res.status(400).json({ error: 'Input penyesuaian stok tidak valid.' });
  }
  await withTransaction(async (client) => {
    const r = await client.query('SELECT * FROM ingredients WHERE id = $1 FOR UPDATE', [ingredientId]);
    if (!r.rows[0]) throw Object.assign(new Error('Bahan baku tidak ditemukan.'), { status: 404 });
    const ing = r.rows[0];
    const before = Number(ing.stock);
    const after = mode === 'masuk' ? Number((before + amount).toFixed(3)) : Number((before - amount).toFixed(3));
    if (after < 0) throw Object.assign(new Error('Stok tidak boleh negatif.'), { status: 400 });

    const dISO = date || todayISO();
    await client.query('UPDATE ingredients SET stock = $1, updated_at = NOW() WHERE id = $2', [after, ingredientId]);
    await client.query(
      `INSERT INTO stock_movements(id,ingredient_id,ingredient_name,type,source,qty,unit,stock_before,stock_after,date,reference_no,user_name,note)
       VALUES($1,$2,$3,$4,'manual',$5,$6,$7,$8,$9,$10,$11,$12)`,
      [uid('mov'), ing.id, ing.name, mode, amount, ing.unit, before, after, dISO, mode === 'masuk' ? 'RESTOK' : 'ADJ-OUT', req.user.name, note || 'Penyesuaian manual']
    );
    if (mode === 'masuk' && recordExpense && Number(expenseAmount) > 0) {
      await client.query(
        'INSERT INTO expenses(id,title,category,amount,date,note) VALUES($1,$2,$3,$4,$5,$6)',
        [uid('exp'), `Pembelian ${ing.name} (${amount} ${ing.unit})`, 'Pembelian bahan baku', Math.round(Number(expenseAmount)), dISO, note || 'Otomatis dari restok']
      );
    }
  });
  broadcast({ scope: 'inventory', actorId: req.user.id });
  res.json({ ok: true });
}));

// ---------------- ADMIN CRUD ENDPOINTS ----------------
app.post('/api/categories', requireAuth, requireAdmin, wrap(async (req, res) => {
  const id = req.body.id || uid('cat');
  const name = String(req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Nama kategori wajib diisi.' });
  await pool.query('INSERT INTO categories(id,name) VALUES($1,$2) ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name', [id, name]);
  broadcast({ scope: 'products', actorId: req.user.id });
  res.json({ id, name });
}));

app.delete('/api/categories/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  await pool.query('DELETE FROM categories WHERE id = $1', [req.params.id]);
  broadcast({ scope: 'products', actorId: req.user.id });
  res.json({ ok: true });
}));

app.put('/api/products/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  const p = req.body;
  const id = req.params.id;
  await pool.query(
    `INSERT INTO products(id,name,category_id,price,available,description,image)
     VALUES($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,category_id=EXCLUDED.category_id,price=EXCLUDED.price,available=EXCLUDED.available,description=EXCLUDED.description,image=EXCLUDED.image`,
    [id, p.name, p.categoryId, Math.round(Number(p.price) || 0), p.available !== false, p.description || '', p.image || '']
  );
  broadcast({ scope: 'products', actorId: req.user.id });
  res.json({ ok: true, id });
}));

app.delete('/api/products/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  await pool.query('DELETE FROM products WHERE id = $1', [req.params.id]);
  broadcast({ scope: 'products', actorId: req.user.id });
  res.json({ ok: true });
}));

app.put('/api/products/:id/recipes', requireAuth, requireAdmin, wrap(async (req, res) => {
  const rows = Array.isArray(req.body.recipes) ? req.body.recipes : [];
  await withTransaction(async (client) => {
    await client.query('DELETE FROM recipes WHERE product_id = $1', [req.params.id]);
    for (const r of rows) {
      if (r.ingredientId && Number(r.amount) > 0) {
        await client.query(
          'INSERT INTO recipes(id,product_id,ingredient_id,amount,unit) VALUES($1,$2,$3,$4,$5)',
          [uid('rcp'), req.params.id, r.ingredientId, Number(r.amount), r.unit]
        );
      }
    }
  });
  broadcast({ scope: 'products', actorId: req.user.id });
  res.json({ ok: true });
}));

app.put('/api/ingredients/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  const i = req.body;
  const id = req.params.id;
  await withTransaction(async (client) => {
    const prev = await client.query('SELECT stock FROM ingredients WHERE id = $1', [id]);
    const before = prev.rows[0] ? Number(prev.rows[0].stock) : 0;
    const stock = Number(i.stock) || 0;
    await client.query(
      `INSERT INTO ingredients(id,name,stock,min_stock,unit,updated_at)
       VALUES($1,$2,$3,$4,$5,NOW())
       ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,stock=EXCLUDED.stock,min_stock=EXCLUDED.min_stock,unit=EXCLUDED.unit,updated_at=NOW()`,
      [id, i.name, stock, Number(i.minStock) || 0, i.unit]
    );
    if (before !== stock) {
      await client.query(
        `INSERT INTO stock_movements(id,ingredient_id,ingredient_name,type,source,qty,unit,stock_before,stock_after,date,reference_no,user_name,note)
         VALUES($1,$2,$3,$4,'manual',$5,$6,$7,$8,$9,'EDIT-STOK',$10,'Pembaruan stok admin')`,
        [uid('mov'), id, i.name, stock >= before ? 'masuk' : 'keluar', Math.abs(Number((stock - before).toFixed(3))), i.unit, before, stock, todayISO(), req.user.name]
      );
    }
  });
  broadcast({ scope: 'inventory', actorId: req.user.id });
  res.json({ ok: true, id });
}));

app.delete('/api/ingredients/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  await pool.query('DELETE FROM ingredients WHERE id = $1', [req.params.id]);
  broadcast({ scope: 'inventory', actorId: req.user.id });
  res.json({ ok: true });
}));

app.put('/api/expenses/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  const e = req.body;
  await pool.query(
    `INSERT INTO expenses(id,title,category,amount,date,note)
     VALUES($1,$2,$3,$4,$5,$6)
     ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title,category=EXCLUDED.category,amount=EXCLUDED.amount,date=EXCLUDED.date,note=EXCLUDED.note`,
    [req.params.id, e.title, e.category, Math.round(Number(e.amount) || 0), e.date, e.note || '']
  );
  broadcast({ scope: 'finance', actorId: req.user.id });
  res.json({ ok: true });
}));

app.delete('/api/expenses/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  await pool.query('DELETE FROM expenses WHERE id = $1', [req.params.id]);
  broadcast({ scope: 'finance', actorId: req.user.id });
  res.json({ ok: true });
}));

app.put('/api/users/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  const u = req.body;
  const id = req.params.id;
  const exists = await pool.query('SELECT id FROM users WHERE id = $1', [id]);
  if (!exists.rows[0]) {
    if (!u.password || String(u.password).length < 6) {
      return res.status(400).json({ error: 'Password minimal 6 karakter.' });
    }
    const hash = await bcrypt.hash(u.password, 10);
    await pool.query(
      'INSERT INTO users(id,name,username,password_hash,role,active) VALUES($1,$2,$3,$4,$5,$6)',
      [id, u.name, String(u.username).toLowerCase().trim(), hash, u.role === 'admin' ? 'admin' : 'kasir', u.active !== false]
    );
  } else {
    if (u.password && String(u.password).length >= 6) {
      const hash = await bcrypt.hash(u.password, 10);
      await pool.query('UPDATE users SET name=$1,role=$2,active=$3,password_hash=$4 WHERE id=$5', [u.name, u.role === 'admin' ? 'admin' : 'kasir', u.active !== false, hash, id]);
    } else {
      await pool.query('UPDATE users SET name=$1,role=$2,active=$3 WHERE id=$4', [u.name, u.role === 'admin' ? 'admin' : 'kasir', u.active !== false, id]);
    }
  }
  res.json({ ok: true });
}));

app.delete('/api/users/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ error: 'Tidak dapat menghapus akun sendiri.' });
  await pool.query('DELETE FROM users WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
}));

app.put('/api/settings', requireAuth, requireAdmin, wrap(async (req, res) => {
  const entries = Object.entries(req.body || {});
  await withTransaction(async (client) => {
    for (const [k, v] of entries) {
      await client.query(
        'INSERT INTO settings(key,value) VALUES($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value',
        [k, String(v == null ? '' : v)]
      );
    }
  });
  broadcast({ scope: 'settings', actorId: req.user.id });
  res.json({ ok: true });
}));

app.post('/api/sync-logs', requireAuth, wrap(async (req, res) => {
  const l = req.body;
  const id = l.id || uid('sync');
  await pool.query(
    'INSERT INTO sync_logs(id,action,scope,file_name,record_count,status,user_name,note,date) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',
    [id, l.action === 'import' ? 'import' : 'export', l.scope || '', l.fileName || '', Number(l.recordCount) || 0, l.status || 'Berhasil', req.user.name, l.note || '', todayISO()]
  );
  await pool.query(
    "INSERT INTO settings(key,value) VALUES('lastExcelSyncAt',$1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value",
    [new Date().toISOString()]
  );
  broadcast({ scope: 'sync_logs', actorId: req.user.id });
  res.json({ ok: true, id });
}));

// Error handler
app.use((err, _req, res, _next) => {
  console.error('[API ERROR]', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Terjadi kesalahan server.' });
});

async function start() {
  await migrate();
  if (process.env.SEED_DEMO === 'true') {
    await seedIfNeeded();
  }
  const server = http.createServer(app);
  attachRealtime(server);
  server.listen(PORT, () => {
    console.log(`[COZY COFFEE API] Berjalan di port ${PORT} (WebSocket: /ws)`);
  });
}

start().catch((err) => {
  console.error('[FATAL] Gagal memulai server:', err);
  process.exit(1);
});
