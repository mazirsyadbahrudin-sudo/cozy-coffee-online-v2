/* ============================================================
   COZY COFFEE — Interactive High-DPI Canvas Charts (Zero CDN)
   Supports Grouped Bar, Area/Line & Donut charts with tooltips
   ============================================================ */
window.CC = window.CC || {};

(function (CC) {
  'use strict';

  function getTooltip(wrap) {
    let tt = wrap.querySelector('.chart-tooltip');
    if (!tt) {
      tt = document.createElement('div');
      tt.className = 'chart-tooltip';
      tt.style.opacity = '0';
      wrap.appendChild(tt);
    }
    return tt;
  }

  function setupCanvas(canvas) {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(200, Math.floor(rect.height));
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    return { ctx, w, h };
  }

  function niceMax(val) {
    if (val <= 0) return 100000;
    const exp = Math.floor(Math.log10(val));
    const base = Math.pow(10, exp);
    const f = val / base;
    let nf = 10;
    if (f <= 1.2) nf = 1.2;
    else if (f <= 1.5) nf = 1.5;
    else if (f <= 2) nf = 2;
    else if (f <= 3) nf = 3;
    else if (f <= 5) nf = 5;
    else if (f <= 7.5) nf = 7.5;
    return nf * base;
  }

  function roundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  // Grouped Bar Chart (e.g., Pemasukan vs Pengeluaran)
  function renderGroupedBar(canvasId, { labels = [], series = [] }) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const wrap = canvas.parentElement;
    const { ctx, w, h } = setupCanvas(canvas);
    const tt = getTooltip(wrap);

    const pad = { top: 20, right: 16, bottom: 38, left: 60 };
    const cw = w - pad.left - pad.right;
    const ch = h - pad.top - pad.bottom;

    let maxVal = 0;
    series.forEach(s => s.data.forEach(v => { if (v > maxVal) maxVal = v; }));
    const yMax = niceMax(maxVal);
    const ticks = 4;

    const draw = (hoverIdx = -1) => {
      ctx.clearRect(0, 0, w, h);

      // Grid & Y labels
      ctx.font = '11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= ticks; i++) {
        const val = (yMax / ticks) * i;
        const y = pad.top + ch - (ch * i / ticks);
        ctx.strokeStyle = i === 0 ? '#D9C6B4' : '#EFE7DC';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(w - pad.right, y);
        ctx.stroke();

        ctx.fillStyle = '#8C7668';
        ctx.fillText(CC.formatCompactRupiah(val), pad.left - 8, y);
      }

      const n = Math.max(1, labels.length);
      const groupW = cw / n;
      const barGap = 3;
      const sCount = series.length || 1;
      const usableW = Math.min(groupW * 0.72, 46);
      const barW = Math.max(4, (usableW - barGap * (sCount - 1)) / sCount);

      labels.forEach((lbl, idx) => {
        const gx = pad.left + idx * groupW;
        if (idx === hoverIdx) {
          ctx.fillStyle = 'rgba(223, 203, 178, 0.25)';
          ctx.fillRect(gx + 2, pad.top, groupW - 4, ch);
        }
        const totalBarsW = barW * sCount + barGap * (sCount - 1);
        const startX = gx + (groupW - totalBarsW) / 2;

        series.forEach((s, si) => {
          const val = Number(s.data[idx]) || 0;
          const bh = Math.max(val > 0 ? 3 : 0, (val / yMax) * ch);
          const bx = startX + si * (barW + barGap);
          const by = pad.top + ch - bh;
          if (bh > 0) {
            ctx.fillStyle = s.color;
            ctx.globalAlpha = hoverIdx === -1 || hoverIdx === idx ? 1 : 0.45;
            roundedRect(ctx, bx, by, barW, bh, 4);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        });

        // X Labels (skip some if dense)
        const step = labels.length > 14 ? 2 : 1;
        if (idx % step === 0 || idx === labels.length - 1) {
          ctx.fillStyle = idx === hoverIdx ? '#4A2C1D' : '#8C7668';
          ctx.font = idx === hoverIdx ? 'bold 11px "Plus Jakarta Sans", sans-serif' : '11px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(lbl, gx + groupW / 2, pad.top + ch + 10);
        }
      });
    };

    draw(-1);

    canvas.onmousemove = (e) => {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      if (mx < pad.left || mx > w - pad.right || my < pad.top || my > pad.top + ch) {
        draw(-1);
        tt.style.opacity = '0';
        return;
      }
      const idx = Math.min(labels.length - 1, Math.max(0, Math.floor((mx - pad.left) / (cw / labels.length))));
      draw(idx);
      const rowsHtml = series.map(s =>
        `<div class="tt-row"><span style="color:${s.color}">● ${CC.esc(s.label)}</span><strong>${CC.formatRupiah(s.data[idx] || 0)}</strong></div>`
      ).join('');
      tt.innerHTML = `<strong>${CC.esc(labels[idx])}</strong>${rowsHtml}`;
      tt.style.left = Math.min(w - 90, Math.max(90, pad.left + (idx + 0.5) * (cw / labels.length))) + 'px';
      tt.style.top = Math.max(58, my - 10) + 'px';
      tt.style.opacity = '1';
    };
    canvas.onmouseleave = () => { draw(-1); tt.style.opacity = '0'; };
  }

  // Smooth Area Line Chart (e.g., Pendapatan Bulanan)
  function renderAreaLine(canvasId, { labels = [], data = [], label = 'Pendapatan', color = '#6F4530', fillColor = 'rgba(139, 94, 60, 0.18)' }) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const wrap = canvas.parentElement;
    const { ctx, w, h } = setupCanvas(canvas);
    const tt = getTooltip(wrap);

    const pad = { top: 22, right: 20, bottom: 38, left: 60 };
    const cw = w - pad.left - pad.right;
    const ch = h - pad.top - pad.bottom;

    const maxVal = Math.max(...data, 0);
    const yMax = niceMax(maxVal);
    const ticks = 4;

    const pts = labels.map((lbl, i) => ({
      x: labels.length === 1 ? pad.left + cw / 2 : pad.left + (cw * i) / (labels.length - 1),
      y: pad.top + ch - ((Number(data[i]) || 0) / yMax) * ch,
      val: Number(data[i]) || 0,
      lbl
    }));

    const draw = (hoverIdx = -1) => {
      ctx.clearRect(0, 0, w, h);

      ctx.font = '11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= ticks; i++) {
        const val = (yMax / ticks) * i;
        const y = pad.top + ch - (ch * i / ticks);
        ctx.strokeStyle = i === 0 ? '#D9C6B4' : '#EFE7DC';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(w - pad.right, y);
        ctx.stroke();
        ctx.fillStyle = '#8C7668';
        ctx.fillText(CC.formatCompactRupiah(val), pad.left - 8, y);
      }

      if (pts.length > 0) {
        // Area gradient
        const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + ch);
        grad.addColorStop(0, fillColor);
        grad.addColorStop(1, 'rgba(139, 94, 60, 0.01)');

        ctx.beginPath();
        ctx.moveTo(pts[0].x, pad.top + ch);
        pts.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.lineTo(pts[pts.length - 1].x, pad.top + ch);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Stroke line
        ctx.beginPath();
        pts.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();

        // Guide line on hover
        if (hoverIdx >= 0 && pts[hoverIdx]) {
          ctx.save();
          ctx.strokeStyle = '#C6A07A';
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pts[hoverIdx].x, pad.top);
          ctx.lineTo(pts[hoverIdx].x, pad.top + ch);
          ctx.stroke();
          ctx.restore();
        }

        // Points & X labels
        pts.forEach((p, i) => {
          const isH = i === hoverIdx;
          ctx.beginPath();
          ctx.arc(p.x, p.y, isH ? 6.5 : 4, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.strokeStyle = color;
          ctx.lineWidth = isH ? 3 : 2.5;
          ctx.stroke();

          ctx.fillStyle = isH ? '#4A2C1D' : '#8C7668';
          ctx.font = isH ? 'bold 11px "Plus Jakarta Sans", sans-serif' : '11px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(p.lbl, p.x, pad.top + ch + 10);
        });
      }
    };

    draw(-1);

    canvas.onmousemove = (e) => {
      if (!pts.length) return;
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      let best = 0;
      let minDist = Infinity;
      pts.forEach((p, i) => {
        const d = Math.abs(p.x - mx);
        if (d < minDist) { minDist = d; best = i; }
      });
      draw(best);
      const p = pts[best];
      tt.innerHTML = `<strong>${CC.esc(p.lbl)}</strong><div class="tt-row"><span>${CC.esc(label)}</span><strong>${CC.formatRupiah(p.val)}</strong></div>`;
      tt.style.left = Math.min(w - 85, Math.max(85, p.x)) + 'px';
      tt.style.top = Math.max(54, p.y - 8) + 'px';
      tt.style.opacity = '1';
    };
    canvas.onmouseleave = () => { draw(-1); tt.style.opacity = '0'; };
  }

  // Donut Chart for Breakdown
  function renderDonut(canvasId, { items = [] }) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const { ctx, w, h } = setupCanvas(canvas);
    ctx.clearRect(0, 0, w, h);

    const total = items.reduce((s, it) => s + (Number(it.value) || 0), 0);
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) * 0.36;
    const thickness = Math.max(18, radius * 0.42);

    if (total <= 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = '#EFE7DC';
      ctx.lineWidth = thickness;
      ctx.stroke();
      ctx.fillStyle = '#9C887B';
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Belum ada data', cx, cy);
      return;
    }

    let startAngle = -Math.PI / 2;
    items.forEach(it => {
      const v = Number(it.value) || 0;
      if (v <= 0) return;
      const slice = (v / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startAngle, startAngle + slice - 0.02);
      ctx.strokeStyle = it.color;
      ctx.lineWidth = thickness;
      ctx.lineCap = 'butt';
      ctx.stroke();
      startAngle += slice;
    });

    ctx.fillStyle = '#766155';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Total', cx, cy - 10);

    ctx.fillStyle = '#4A2C1D';
    ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(CC.formatCompactRupiah(total), cx, cy + 10);
  }

  CC.Charts = { renderGroupedBar, renderAreaLine, renderDonut };
})(window.CC);
