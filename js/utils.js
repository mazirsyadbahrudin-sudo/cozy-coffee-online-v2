/* ============================================================
   COZY COFFEE — Utilities, Formatting, Icons, Exports & Art
   ============================================================ */
window.CC = window.CC || {};

(function (CC) {
  'use strict';

  const MONTHS_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const MONTHS_SHORT_ID = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
  ];
  const DAYS_ID = [
    'Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'
  ];

  // Escape HTML safely
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Unique ID generator
  function uid(prefix) {
    const p = prefix ? prefix + '_' : '';
    return p + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  // Number & Currency Formatting (Rupiah)
  function formatRupiah(value, withPrefix = true) {
    const num = Math.round(Number(value) || 0);
    const sign = num < 0 ? '-' : '';
    const abs = Math.abs(num);
    const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return withPrefix ? `${sign}Rp ${formatted}` : `${sign}${formatted}`;
  }

  function formatCompactRupiah(value) {
    const num = Number(value) || 0;
    const sign = num < 0 ? '-' : '';
    const abs = Math.abs(num);
    if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(1).replace('.', ',')} M`;
    if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(abs % 1e6 === 0 ? 0 : 1).replace('.', ',')} jt`;
    if (abs >= 1e3) return `${sign}${Math.round(abs / 1e3)} rb`;
    return `${sign}${Math.round(abs)}`;
  }

  function formatNumber(value, decimals = 0) {
    const num = Number(value) || 0;
    return num.toLocaleString('id-ID', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  // Indonesian Date Helpers (Local Timezone)
  function pad2(n) { return String(n).padStart(2, '0'); }

  function toISODate(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function getTodayISO() {
    return toISODate(new Date());
  }

  function parseISODate(iso) {
    if (!iso) return new Date();
    const parts = String(iso).slice(0, 10).split('-').map(Number);
    return new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  }

  function shiftDateISO(iso, deltaDays) {
    const d = parseISODate(iso);
    d.setDate(d.getDate() + deltaDays);
    return toISODate(d);
  }

  function getMonthKey(isoOrDate) {
    if (typeof isoOrDate === 'string' && /^\d{4}-\d{2}/.test(isoOrDate)) {
      return isoOrDate.slice(0, 7);
    }
    const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  }

  function shiftMonthKey(monthKey, deltaMonths) {
    const [y, m] = monthKey.split('-').map(Number);
    const d = new Date(y, m - 1 + deltaMonths, 1);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  }

  function getMonthLabelID(monthKey, short = false) {
    const [y, m] = String(monthKey).split('-').map(Number);
    const name = short ? MONTHS_SHORT_ID[m - 1] : MONTHS_ID[m - 1];
    return `${name || ''} ${y || ''}`.trim();
  }

  function formatDateID(isoOrDate, shortMonth = false) {
    if (!isoOrDate) return '-';
    const d = (typeof isoOrDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(isoOrDate))
      ? parseISODate(isoOrDate)
      : new Date(isoOrDate);
    if (isNaN(d)) return '-';
    const mon = shortMonth ? MONTHS_SHORT_ID[d.getMonth()] : MONTHS_ID[d.getMonth()];
    return `${d.getDate()} ${mon} ${d.getFullYear()}`;
  }

  function formatDateLongID(isoOrDate) {
    const d = isoOrDate instanceof Date ? isoOrDate : parseISODate(isoOrDate);
    return `${DAYS_ID[d.getDay()]}, ${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
  }

  function formatDateTimeID(isoTimestamp) {
    if (!isoTimestamp) return '-';
    const d = new Date(isoTimestamp);
    if (isNaN(d)) return '-';
    return `${d.getDate()} ${MONTHS_SHORT_ID[d.getMonth()]} ${d.getFullYear()}, ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function getCurrentWeekRange() {
    const now = new Date();
    const day = now.getDay(); // 0=Min, 1=Sen
    const diffToMon = day === 0 ? -6 : 1 - day;
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    return { start: toISODate(start), end: toISODate(end) };
  }

  function getMonthRange(monthKey) {
    const [y, m] = monthKey.split('-').map(Number);
    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 0);
    return { start: toISODate(start), end: toISODate(end) };
  }

  // Unit Conversion (gram <-> kilogram, ml <-> liter, pcs <-> pcs)
  const UNIT_MAP = {
    gram: { group: 'weight', factor: 1, label: 'gram' },
    g: { group: 'weight', factor: 1, label: 'gram' },
    kilogram: { group: 'weight', factor: 1000, label: 'kg' },
    kg: { group: 'weight', factor: 1000, label: 'kg' },
    ml: { group: 'volume', factor: 1, label: 'ml' },
    liter: { group: 'volume', factor: 1000, label: 'liter' },
    l: { group: 'volume', factor: 1000, label: 'liter' },
    pcs: { group: 'count', factor: 1, label: 'pcs' }
  };

  function normalizeUnit(u) {
    const k = String(u || 'pcs').toLowerCase().trim();
    if (k === 'g') return 'gram';
    if (k === 'kg') return 'kilogram';
    if (k === 'l') return 'liter';
    return UNIT_MAP[k] ? k : 'pcs';
  }

  function convertUnit(amount, fromUnit, toUnit) {
    const val = Number(amount) || 0;
    const f = UNIT_MAP[normalizeUnit(fromUnit)];
    const t = UNIT_MAP[normalizeUnit(toUnit)];
    if (!f || !t || f.group !== t.group) return val;
    return (val * f.factor) / t.factor;
  }

  function getCompatibleUnits(baseUnit) {
    const norm = normalizeUnit(baseUnit);
    const grp = (UNIT_MAP[norm] || UNIT_MAP.pcs).group;
    if (grp === 'weight') return ['gram', 'kilogram'];
    if (grp === 'volume') return ['ml', 'liter'];
    return ['pcs'];
  }

  function formatStockQty(qty, unit) {
    const n = Number(qty) || 0;
    const rounded = Math.abs(n % 1) < 0.0001 ? Math.round(n) : Number(n.toFixed(2));
    return `${rounded.toLocaleString('id-ID')} ${unit}`;
  }

  function getStockStatus(qty, minQty) {
    const q = Number(qty) || 0;
    const min = Number(minQty) || 0;
    if (q <= 0) return { key: 'empty', label: 'Habis', badge: 'badge-danger' };
    if (q <= min) return { key: 'low', label: 'Hampir Habis', badge: 'badge-warning' };
    return { key: 'ok', label: 'Tersedia', badge: 'badge-success' };
  }

  // SHA-256 pure JS fallback (for non-secure LAN HTTP contexts)
  function sha256Fallback(ascii) {
    function rightRotate(value, amount) { return (value >>> amount) | (value << (32 - amount)); }
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = '';
    const words = [];
    const asciiBitLength = ascii.length * 8;
    let hash = sha256Fallback.h = sha256Fallback.h || [];
    const k = sha256Fallback.k = sha256Fallback.k || [];
    let primeCounter = k.length;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = ((asciiBitLength / maxWord) | 0);
    words[words.length] = (asciiBitLength);
    let h = hash.slice(0, 8);
    for (let j = 0; j < words.length;) {
      const w = words.slice(j, j += 16);
      const oldHash = h.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = h[0], e = h[4];
        const temp1 = h[7]
          + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
          + ((e & h[5]) ^ ((~e) & h[6]))
          + k[i]
          + (w[i] = (i < 16) ? w[i] : (
            w[i - 16]
            + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
            + w[i - 7]
            + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
          + ((a & h[1]) ^ (a & h[2]) ^ (h[1] & h[2]));
        h = [(temp1 + temp2) | 0].concat(h);
        h[4] = (h[4] + temp1) | 0;
        h.length = 8;
      }
      for (let i = 0; i < 8; i++) h[i] = (h[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (h[i] >> (j * 8)) & 255;
        result += ((b < 16) ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  async function hashPassword(password, salt) {
    const s = salt || 'cozy_coffee_v1';
    const text = `${s}::${password}::cozy`;
    if (window.crypto && window.crypto.subtle) {
      try {
        const data = new TextEncoder().encode(text);
        const digest = await window.crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
      } catch (e) { /* fallback below */ }
    }
    return sha256Fallback(unescape(encodeURIComponent(text)));
  }

  // Crisp Lucide-style inline SVG icons
  const ICONS = {
    coffee: '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/>',
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>',
    pos: '<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h12"/><path d="M8 21h8M12 18v3"/>',
    income: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    trendingUp: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    trendingDown: '<polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/>',
    expense: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8M8 11h8M8 15h5"/>',
    report: '<path d="M3 3v18h18"/><path d="M7 16v-5M12 16V8M17 16v-3"/>',
    inventory: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
    products: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    menu: '<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    minus: '<line x1="5" y1="12" x2="19" y2="12"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
    qris: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM18 14h3v1M14 18v3h1"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    wallet: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
    arrowDownLeft: '<line x1="17" y1="7" x2="7" y2="17"/><polyline points="17 17 7 17 7 7"/>',
    arrowUpRight: '<line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>'
  };

  function icon(name, size = 18, extraClass = '') {
    const body = ICONS[name] || ICONS.coffee;
    return `<svg class="${extraClass}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  // Toast Notifications
  function toast(message, type = 'info', duration = 3600) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const iconName = type === 'success' ? 'check' : (type === 'danger' || type === 'warning' ? 'alert' : 'bell');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `${icon(iconName, 18)}<div>${esc(message)}</div>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(20px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, duration);
  }

  // Modal System
  function openModal({ title, bodyHtml, footerHtml = '', size = '', onOpen = null, closeOnBackdrop = true }) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = `
      <div class="modal-box ${size}">
        <div class="modal-header">
          <h3>${esc(title)}</h3>
          <button type="button" class="icon-btn sm" id="modal-x-btn" aria-label="Tutup">${icon('x', 16)}</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    `;
    root.classList.remove('hidden');
    document.getElementById('modal-x-btn').addEventListener('click', closeModal);
    root.onclick = (e) => {
      if (closeOnBackdrop && e.target === root) closeModal();
    };
    if (typeof onOpen === 'function') onOpen(root);
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.classList.add('hidden');
    root.innerHTML = '';
    root.onclick = null;
  }

  function confirmDialog({ title = 'Konfirmasi', message, confirmText = 'Ya, Lanjutkan', cancelText = 'Batal', danger = false }) {
    return new Promise((resolve) => {
      const root = document.getElementById('confirm-root');
      root.innerHTML = `
        <div class="modal-box sm">
          <div class="modal-header">
            <h3>${esc(title)}</h3>
            <button type="button" class="icon-btn sm" id="cf-x">${icon('x', 16)}</button>
          </div>
          <div class="modal-body">
            <p style="font-size:14px;color:var(--text-main);line-height:1.6;">${message}</p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cf-cancel">${esc(cancelText)}</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="cf-ok">${esc(confirmText)}</button>
          </div>
        </div>
      `;
      root.classList.remove('hidden');
      const done = (val) => {
        root.classList.add('hidden');
        root.innerHTML = '';
        resolve(val);
      };
      document.getElementById('cf-x').onclick = () => done(false);
      document.getElementById('cf-cancel').onclick = () => done(false);
      document.getElementById('cf-ok').onclick = () => done(true);
    });
  }

  // Image Resize / Compress for IndexedDB Storage
  function compressImage(file, maxW = 480, maxH = 360, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Format gambar tidak valid.'));
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxW || h > maxH) {
            const ratio = Math.min(maxW / w, maxH / h);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // Download helper
  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 300);
  }

  // Excel XML (.xls) Export — opens natively in Microsoft Excel, LibreOffice & Google Sheets
  function downloadExcelXML(filename, sheetName, title, subtitle, headers, rows, summaryRows = []) {
    const xmlEsc = (s) => String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    const colCount = headers.length;
    const headerCells = headers.map(h =>
      `<Cell ss:StyleID="hdr"><Data ss:Type="String">${xmlEsc(h)}</Data></Cell>`
    ).join('');

    const bodyRows = rows.map((r, ri) => {
      const cells = r.map(cell => {
        if (typeof cell === 'number' && isFinite(cell)) {
          return `<Cell ss:StyleID="${ri % 2 ? 'numAlt' : 'num'}"><Data ss:Type="Number">${cell}</Data></Cell>`;
        }
        return `<Cell ss:StyleID="${ri % 2 ? 'txtAlt' : 'txt'}"><Data ss:Type="String">${xmlEsc(cell)}</Data></Cell>`;
      }).join('');
      return `<Row ss:Height="20">${cells}</Row>`;
    }).join('');

    const sumRows = summaryRows.map(sr => {
      const cells = sr.map(cell => {
        if (typeof cell === 'number' && isFinite(cell)) {
          return `<Cell ss:StyleID="sumNum"><Data ss:Type="Number">${cell}</Data></Cell>`;
        }
        return `<Cell ss:StyleID="sumTxt"><Data ss:Type="String">${xmlEsc(cell)}</Data></Cell>`;
      }).join('');
      return `<Row ss:Height="22">${cells}</Row>`;
    }).join('');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="title"><Font ss:Bold="1" ss:Size="15" ss:Color="#4A2C1D"/></Style>
  <Style ss:ID="sub"><Font ss:Size="10" ss:Color="#766155"/></Style>
  <Style ss:ID="hdr">
   <Font ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#4A2C1D" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#331E14"/></Borders>
   <Alignment ss:Vertical="Center"/>
  </Style>
  <Style ss:ID="txt"><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E8DCD0"/></Borders><Alignment ss:Vertical="Center"/></Style>
  <Style ss:ID="txtAlt"><Interior ss:Color="#FAF6F0" ss:Pattern="Solid"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E8DCD0"/></Borders><Alignment ss:Vertical="Center"/></Style>
  <Style ss:ID="num"><NumberFormat ss:Format="#,##0"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E8DCD0"/></Borders><Alignment ss:Horizontal="Right" ss:Vertical="Center"/></Style>
  <Style ss:ID="numAlt"><Interior ss:Color="#FAF6F0" ss:Pattern="Solid"/><NumberFormat ss:Format="#,##0"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E8DCD0"/></Borders><Alignment ss:Horizontal="Right" ss:Vertical="Center"/></Style>
  <Style ss:ID="sumTxt"><Font ss:Bold="1" ss:Color="#4A2C1D"/><Interior ss:Color="#EFE4D4" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>
  <Style ss:ID="sumNum"><Font ss:Bold="1" ss:Color="#4A2C1D"/><Interior ss:Color="#EFE4D4" ss:Pattern="Solid"/><NumberFormat ss:Format="#,##0"/><Alignment ss:Horizontal="Right" ss:Vertical="Center"/></Style>
 </Styles>
 <Worksheet ss:Name="${xmlEsc(sheetName.slice(0, 30))}">
  <Table>
   ${headers.map(() => '<Column ss:Width="135"/>').join('')}
   <Row ss:Height="26"><Cell ss:MergeAcross="${Math.max(0, colCount - 1)}" ss:StyleID="title"><Data ss:Type="String">${xmlEsc(title)}</Data></Cell></Row>
   <Row ss:Height="18"><Cell ss:MergeAcross="${Math.max(0, colCount - 1)}" ss:StyleID="sub"><Data ss:Type="String">${xmlEsc(subtitle)}</Data></Cell></Row>
   <Row ss:Height="10"/>
   <Row ss:Height="24">${headerCells}</Row>
   ${bodyRows}
   ${sumRows ? '<Row ss:Height="6"/>' + sumRows : ''}
  </Table>
 </Worksheet>
</Workbook>`;
    triggerDownload(new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' }), filename.endsWith('.xls') ? filename : filename + '.xls');
  }

  // CSV Export (UTF-8 BOM)
  function downloadCSV(filename, headers, rows) {
    const csvCell = (v) => {
      const s = String(v == null ? '' : v).replace(/"/g, '""');
      return /[",\n;]/.test(s) ? `"${s}"` : s;
    };
    const lines = [headers.map(csvCell).join(',')];
    rows.forEach(r => lines.push(r.map(csvCell).join(',')));
    triggerDownload(new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' }), filename);
  }

  // Warm Editorial SVG Product Artwork (offline, crisp, zero broken images)
  function makeProductArt(variant, label = '') {
    const palettes = {
      'kopi-susu': ['#F5E8D7', '#DFC09B', '#6F4228', '#3B1F11', 'iced'],
      'americano': ['#EFE5D8', '#D8C3AA', '#3A1F12', '#1F0F08', 'iced-dark'],
      'latte': ['#F6EDE0', '#E3CBB0', '#9E6E47', '#5D3A21', 'hot-cup'],
      'cappuccino': ['#F3E6D6', '#DEC2A2', '#8A5633', '#4E2D18', 'hot-foam'],
      'caramel': ['#F7EAD6', '#E8C58E', '#9C5E28', '#522C10', 'iced'],
      'mocha': ['#EFE2D6', '#D4B199', '#5A3222', '#2E160D', 'iced'],
      'chocolate': ['#EFE3DA', '#D2B29C', '#6A3B27', '#381B10', 'hot-cup'],
      'matcha': ['#ECF2E6', '#C8DCB8', '#6B9652', '#3F632C', 'matcha'],
      'taro': ['#F2ECF5', '#D6C4E0', '#8C6AA3', '#593C6E', 'iced'],
      'redvelvet': ['#F7E9EB', '#E4BDC3', '#9E384A', '#611D29', 'iced'],
      'lemon-tea': ['#FBF2DC', '#F0D594', '#C48120', '#7E4D0E', 'tea-lemon'],
      'peach-tea': ['#FBECE3', '#F0C2A5', '#D16C3D', '#8C3F1D', 'tea-lemon'],
      'lychee-tea': ['#F5F0E8', '#E2D6C3', '#B89B74', '#7C6240', 'tea-lemon'],
      'croissant': ['#F8ECDC', '#E8CA9C', '#C4843D', '#7E4D1B', 'croissant'],
      'roti-bakar': ['#F6E8D8', '#E2C099', '#A8642D', '#5F3312', 'toast'],
      'french-fries': ['#FBF1DB', '#F0D593', '#D49A2A', '#8D5F10', 'fries'],
      'default': ['#F4EDE2', '#DFCBB2', '#7E5233', '#4A2C1D', 'hot-cup']
    };
    const p = palettes[variant] || palettes.default;
    const [bg1, bg2, c1, c2, shape] = p;

    let art = '';
    if (shape === 'iced' || shape === 'iced-dark' || shape === 'matcha') {
      const foam = shape === 'iced-dark' ? '#6D4329' : (shape === 'matcha' ? '#F3F7EE' : '#FFF8EE');
      art = `
        <ellipse cx="160" cy="192" rx="52" ry="11" fill="${c2}" opacity="0.16"/>
        <path d="M182 40 L166 135" stroke="#D9C6B4" stroke-width="7" stroke-linecap="round"/>
        <path d="M182 40 L166 135" stroke="#FFFDF9" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M114 78 L206 78 L194 184 Q192 192 183 192 L137 192 Q128 192 126 184 Z" fill="#FFFFFF" opacity="0.88" stroke="${c2}" stroke-width="2.5"/>
        <path d="M119 104 L201 104 L193 182 Q191 189 183 189 L137 189 Q129 189 127 182 Z" fill="${c1}"/>
        <path d="M118 96 Q160 88 202 96 L201 116 Q160 108 119 116 Z" fill="${foam}" opacity="0.92"/>
        <rect x="132" y="114" width="20" height="18" rx="4" transform="rotate(-12 142 123)" fill="#FFFFFF" opacity="0.35"/>
        <rect x="160" y="122" width="18" height="18" rx="4" transform="rotate(14 169 131)" fill="#FFFFFF" opacity="0.3"/>
        <rect x="142" y="148" width="19" height="17" rx="4" transform="rotate(8 151 156)" fill="#FFFFFF" opacity="0.22"/>
        <path d="M110 78 Q160 54 210 78 Z" fill="#FFFFFF" opacity="0.72" stroke="${c2}" stroke-width="2.2"/>
        <circle cx="160" cy="60" r="8" fill="none" stroke="${c2}" stroke-width="2"/>
      `;
    } else if (shape === 'tea-lemon') {
      art = `
        <ellipse cx="160" cy="192" rx="52" ry="11" fill="${c2}" opacity="0.14"/>
        <path d="M180 42 L166 140" stroke="#7E5233" stroke-width="6" stroke-linecap="round"/>
        <path d="M115 80 L205 80 L194 184 Q192 191 184 191 L136 191 Q128 191 126 184 Z" fill="#FFFDF9" opacity="0.9" stroke="${c2}" stroke-width="2.5"/>
        <path d="M119 98 L201 98 L193 182 Q191 188 183 188 L137 188 Q129 188 127 182 Z" fill="${c1}" opacity="0.88"/>
        <circle cx="148" cy="128" r="18" fill="#FCE08B" stroke="${c2}" stroke-width="2"/>
        <circle cx="148" cy="128" r="13" fill="#F9CC5B"/>
        <rect x="164" y="142" width="18" height="17" rx="4" transform="rotate(15 173 150)" fill="#FFFFFF" opacity="0.4"/>
        <ellipse cx="160" cy="80" rx="45" ry="7" fill="#FFFFFF" opacity="0.65" stroke="${c2}" stroke-width="2"/>
      `;
    } else if (shape === 'croissant') {
      art = `
        <ellipse cx="160" cy="184" rx="78" ry="16" fill="${c2}" opacity="0.14"/>
        <ellipse cx="160" cy="164" rx="76" ry="20" fill="#FFFDF9" stroke="${bg2}" stroke-width="3"/>
        <path d="M98 150 Q112 96 160 94 Q208 96 222 150 Q210 162 194 152 Q182 140 160 140 Q138 140 126 152 Q110 162 98 150 Z" fill="${c1}" stroke="${c2}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M128 106 Q134 128 128 148" stroke="${c2}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <path d="M160 95 Q160 118 160 140" stroke="${c2}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <path d="M192 106 Q186 128 192 148" stroke="${c2}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <path d="M126 112 Q160 100 194 112" stroke="#F8D9A8" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.7"/>
      `;
    } else if (shape === 'toast') {
      art = `
        <ellipse cx="160" cy="184" rx="78" ry="16" fill="${c2}" opacity="0.14"/>
        <ellipse cx="160" cy="164" rx="76" ry="20" fill="#FFFDF9" stroke="${bg2}" stroke-width="3"/>
        <rect x="112" y="96" width="96" height="66" rx="12" fill="#D59A5A" stroke="${c2}" stroke-width="3"/>
        <rect x="120" y="104" width="80" height="50" rx="8" fill="#F2D19E"/>
        <rect x="148" y="116" width="24" height="18" rx="4" fill="#FFF6C9" stroke="#C89E46" stroke-width="2"/>
        <path d="M116 144 Q160 162 204 144" stroke="#5A2F16" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.75"/>
      `;
    } else if (shape === 'fries') {
      art = `
        <ellipse cx="160" cy="190" rx="56" ry="12" fill="${c2}" opacity="0.15"/>
        <g stroke="${c2}" stroke-width="2">
          <rect x="126" y="64" width="12" height="72" rx="4" transform="rotate(-10 132 100)" fill="#F3C14B"/>
          <rect x="144" y="52" width="12" height="80" rx="4" transform="rotate(-3 150 92)" fill="#F8D168"/>
          <rect x="162" y="56" width="12" height="76" rx="4" transform="rotate(4 168 94)" fill="#F0B83E"/>
          <rect x="178" y="68" width="12" height="68" rx="4" transform="rotate(12 184 102)" fill="#F7CC5E"/>
        </g>
        <path d="M112 116 L208 116 L194 186 Q192 192 184 192 L136 192 Q128 192 126 186 Z" fill="#6F4530" stroke="${c2}" stroke-width="2.5"/>
        <path d="M120 128 Q160 144 200 128" fill="none" stroke="#E2C099" stroke-width="2" opacity="0.6"/>
        <circle cx="160" cy="158" r="10" fill="#E8D2B5" opacity="0.9"/>
      `;
    } else {
      // Hot coffee cup / cappuccino
      art = `
        <ellipse cx="160" cy="186" rx="74" ry="16" fill="${c2}" opacity="0.14"/>
        <path d="M140 62 Q134 48 144 36" fill="none" stroke="${c1}" stroke-width="4" stroke-linecap="round" opacity="0.45"/>
        <path d="M160 58 Q154 44 164 30" fill="none" stroke="${c1}" stroke-width="4" stroke-linecap="round" opacity="0.55"/>
        <path d="M180 62 Q174 48 184 36" fill="none" stroke="${c1}" stroke-width="4" stroke-linecap="round" opacity="0.45"/>
        <ellipse cx="160" cy="168" rx="68" ry="16" fill="#FFFDF9" stroke="${bg2}" stroke-width="3"/>
        <path d="M204 102 H214 A18 18 0 0 1 214 138 H200" fill="none" stroke="#FFFDF9" stroke-width="11" stroke-linecap="round"/>
        <path d="M204 102 H214 A18 18 0 0 1 214 138 H200" fill="none" stroke="${c2}" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M108 92 L212 92 L202 152 Q196 172 160 172 Q124 172 118 152 Z" fill="#FFFDF9" stroke="${c2}" stroke-width="2.6"/>
        <ellipse cx="160" cy="92" rx="52" ry="14" fill="${c1}" stroke="${c2}" stroke-width="2.4"/>
        <path d="M146 92 C146 84 156 84 160 90 C164 84 174 84 174 92 C174 98 160 101 160 101 C160 101 146 98 146 92 Z" fill="#FFF7EC" opacity="0.92"/>
      `;
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220" width="320" height="220">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
      </defs>
      <rect width="320" height="220" fill="url(#g)"/>
      <circle cx="56" cy="40" r="46" fill="#FFFFFF" opacity="0.22"/>
      <circle cx="272" cy="186" r="56" fill="#FFFFFF" opacity="0.18"/>
      ${art}
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  // Stylized QRIS SVG (offline simulation card)
  function makeQrisSvg(size = 120) {
    const pattern = [
      '1111111010101111111',
      '1000001001101000001',
      '1011101010001011101',
      '1011101001001011101',
      '1011101011101011101',
      '1000001000101000001',
      '1111111010101111111',
      '0000000011000000000',
      '1011011100110101101',
      '0100100110011010010',
      '1101101011100111011',
      '0000000010011001001',
      '1111111001101011101',
      '1000001010110100010',
      '1011101001001110111',
      '1011101011010010100',
      '1011101000111101011',
      '1000001010100010101',
      '1111111011011011001'
    ];
    let rects = '';
    pattern.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '1') {
          rects += `<rect x="${x + 1}" y="${y + 1}" width="1" height="1" fill="#24150E"/>`;
        }
      }
    });
    return `<svg viewBox="0 0 21 21" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><rect width="21" height="21" fill="#FFFFFF"/>${rects}</svg>`;
  }

  // Generate downloadable PNG Receipt image via Canvas
  function downloadReceiptPNG(tx, items, settings) {
    const storeName = (settings && settings.storeName) || 'COZY COFFEE';
    const storeAddr = (settings && settings.address) || 'Jl. Kopi Hangat No. 24, Bandung';
    const storePhone = (settings && settings.phone) || '0812-3456-7890';
    const footerMsg = (settings && settings.receiptFooter) || 'Terima kasih atas kunjungan Anda!';

    const width = 420;
    const lineH = 22;
    const estHeight = 320 + items.length * 46 + (tx.discountAmount > 0 ? 24 : 0);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = estHeight;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(0, 0, width, estHeight);

    const pad = 26;
    let y = 38;

    const centerText = (text, font, color = '#24150E') => {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.fillText(text, width / 2, y);
    };
    const rowText = (left, right, font = '13px "Courier New", monospace', color = '#2B1C14') => {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.fillText(left, pad, y);
      ctx.textAlign = 'right';
      ctx.fillText(right, width - pad, y);
    };
    const divider = () => {
      ctx.save();
      ctx.strokeStyle = '#BFA995';
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(pad, y);
      ctx.lineTo(width - pad, y);
      ctx.stroke();
      ctx.restore();
      y += 20;
    };

    centerText(storeName.toUpperCase(), 'bold 20px "Courier New", monospace', '#4A2C1D');
    y += 20;
    centerText(storeAddr, '12px "Courier New", monospace', '#6B574B');
    y += 17;
    centerText('Telp: ' + storePhone, '12px "Courier New", monospace', '#6B574B');
    y += 18;
    divider();

    rowText('No. Transaksi', tx.invoiceNo);
    y += lineH;
    rowText('Tanggal', formatDateTimeID(tx.createdAt));
    y += lineH;
    rowText('Kasir', tx.cashierName || '-');
    y += lineH;
    rowText('Pembayaran', tx.paymentMethod);
    y += 14;
    divider();

    items.forEach(it => {
      ctx.font = 'bold 13px "Courier New", monospace';
      ctx.fillStyle = '#24150E';
      ctx.textAlign = 'left';
      ctx.fillText(it.productName, pad, y);
      y += 18;
      rowText(`${it.qty} x ${formatRupiah(it.unitPrice)}`, formatRupiah(it.subtotal), '12px "Courier New", monospace', '#5A4538');
      y += 26;
    });
    divider();

    rowText('Subtotal', formatRupiah(tx.subtotal));
    y += lineH;
    if (tx.discountAmount > 0) {
      rowText('Diskon', '- ' + formatRupiah(tx.discountAmount), '13px "Courier New", monospace', '#B83A3A');
      y += lineH;
    }
    rowText('TOTAL', formatRupiah(tx.total), 'bold 16px "Courier New", monospace', '#4A2C1D');
    y += 24;
    rowText(tx.paymentMethod === 'Tunai' ? 'Tunai' : 'QRIS Dibayar', formatRupiah(tx.cashPaid));
    y += lineH;
    rowText('Kembalian', formatRupiah(tx.changeAmount));
    y += 16;
    divider();

    centerText(footerMsg, '12px "Courier New", monospace', '#4A2C1D');
    y += 18;
    centerText('~ Kopi Hangat, Hari Lebih Nikmat ~', '11px "Courier New", monospace', '#8B7465');

    canvas.toBlob(blob => {
      if (blob) triggerDownload(blob, `Struk_${tx.invoiceNo}.png`);
    }, 'image/png');
  }

  Object.assign(CC, {
    MONTHS_ID, MONTHS_SHORT_ID, DAYS_ID,
    esc, uid,
    formatRupiah, formatCompactRupiah, formatNumber,
    toISODate, getTodayISO, parseISODate, shiftDateISO,
    getMonthKey, shiftMonthKey, getMonthLabelID,
    formatDateID, formatDateLongID, formatDateTimeID,
    getCurrentWeekRange, getMonthRange,
    normalizeUnit, convertUnit, getCompatibleUnits, formatStockQty, getStockStatus,
    hashPassword,
    icon, toast, openModal, closeModal, confirmDialog,
    compressImage, triggerDownload, downloadExcelXML, downloadCSV,
    makeProductArt, makeQrisSvg, downloadReceiptPNG
  });
})(window.CC);
