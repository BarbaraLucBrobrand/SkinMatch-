/* "Your SkinMatch" card: an illustrated story-format image (1080×1920) of the routine, shown in a
   bottom sheet with "Save image" and "Send to friends". Drawn on a canvas, so it works offline and
   the saved image looks exactly like the preview. */

import { APP_URL } from './config.js';
import { DISCLAIMER } from './content.js';
import { openSheet, toast, copyText, formatPrice, productName, esc, ICONS } from './ui.js';
import { skinTypeTitle } from './matching.js';

const W = 1080;
const H = 1920;
const C = {
  bg: '#3A2A25', pink: '#F4C2C2', pinkDeep: '#D9849A', tint: '#FCE8EC', cream: '#F7F1E8', ink: '#3A2A25', sand: '#EBD9C6',
};
const BODY_COLORS = ['#FBF6EF', '#F9DDE2', '#F2E6D8', '#FCEDEF', '#EFE3D3', '#F7D3D9'];
const CAP_COLORS = ['#D9849A', '#3A2A25', '#C9B6A4', '#E8A9B6', '#8C6A5D', '#F4C2C2'];

/** Unique products in routine order: morning first, then evening-only steps. */
export function routineProducts(routine) {
  const seen = new Set();
  const out = [];
  [...routine.am, ...routine.pm].forEach((s) => {
    if (seen.has(s.product.id)) return;
    seen.add(s.product.id);
    out.push({ label: s.label, product: s.product });
  });
  return out.slice(0, 6);
}

/** Card data from the saved routine (Home, Profile), in the same shape as a quiz result. */
export function cardFromStore(ctx) {
  const profile = ctx.profile();
  if (!profile || !ctx.hasRoutine()) return null;
  const steps = (list) => list.map((s) => ({ label: s.step, product: ctx.byId[s.productId] })).filter((s) => s.product);
  const am = steps(ctx.store.routine.AM);
  const pm = steps(ctx.store.routine.PM);
  const total = routineProducts({ am, pm }).reduce((sum, it) => sum + it.product.price, 0);
  return { profile, routine: { am, pm, total: Math.round(total * 100) / 100 } };
}

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function blob(ctx, cx, cy, r, color, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const n = 7;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 0.82 + 0.28 * Math.abs(Math.sin(seed * 3.1 + i * 1.7));
    pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]);
  }
  for (let i = 0; i < n; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % n];
    const mx = (p0[0] + p1[0]) / 2;
    const my = (p0[1] + p1[1]) / 2;
    if (i === 0) ctx.moveTo(mx, my);
    ctx.quadraticCurveTo(p1[0], p1[1], (p1[0] + pts[(i + 2) % n][0]) / 2, (p1[1] + pts[(i + 2) % n][1]) / 2);
  }
  ctx.closePath();
  ctx.fill();
}

function sparkle(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fill();
}

const initials = (brand) => brand.split(/[\s.']+/).filter((w) => w && !/^(of|the|and|de|la|s)$/i.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/** Draws one product as a little illustrated package, bottom-centred at (x0, y0). */
function drawProduct(ctx, p, x0, y0, i, scale = 1) {
  const cx = 0;
  const base = 0;
  const body = BODY_COLORS[i % BODY_COLORS.length];
  const cap = CAP_COLORS[i % CAP_COLORS.length];
  ctx.save();
  ctx.translate(x0, y0);
  ctx.scale(scale, scale);
  ctx.shadowColor = 'rgba(58,42,37,0.18)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  let labelY;
  let labelW;
  switch (p.category) {
    case 'Cleanser': { // pump bottle
      const w = 104; const h = 210;
      ctx.fillStyle = body; rr(ctx, cx - w / 2, base - h, w, h, 30); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = cap; rr(ctx, cx - 22, base - h - 34, 44, 36, 8); ctx.fill();
      rr(ctx, cx - 8, base - h - 70, 16, 40, 6); ctx.fill();
      rr(ctx, cx - 8, base - h - 74, 52, 14, 7); ctx.fill();
      labelY = base - h + 70; labelW = w - 24; break;
    }
    case 'Serum': case 'Treatment': case 'Eye care': { // dropper
      const w = 92; const h = 150;
      ctx.fillStyle = body; rr(ctx, cx - w / 2, base - h, w, h, 22); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = cap; rr(ctx, cx - 26, base - h - 30, 52, 34, 8); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx, base - h - 58, 20, 32, 0, 0, Math.PI * 2); ctx.fill();
      labelY = base - h + 40; labelW = w - 20; break;
    }
    case 'Moisturiser': case 'Mask': case 'Patch': { // jar
      const w = 160; const h = 104;
      ctx.fillStyle = body; rr(ctx, cx - w / 2, base - h, w, h, 26); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = cap; rr(ctx, cx - w / 2 - 6, base - h - 44, w + 12, 50, 16); ctx.fill();
      labelY = base - h + 26; labelW = w - 40; break;
    }
    case 'Sunscreen': { // standing tube
      const w = 100; const h = 230;
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(cx - w / 2 + 6, base - h);
      ctx.lineTo(cx + w / 2 - 6, base - h);
      ctx.lineTo(cx + w / 2, base - 40);
      ctx.lineTo(cx - w / 2, base - 40);
      ctx.closePath(); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(58,42,37,0.12)'; ctx.fillRect(cx - w / 2 + 6, base - h, w - 12, 10);
      ctx.fillStyle = cap; rr(ctx, cx - w / 2 - 2, base - 44, w + 4, 44, 12); ctx.fill();
      labelY = base - h + 60; labelW = w - 24; break;
    }
    case 'Toner pad': { // wide tub
      const w = 170; const h = 92;
      ctx.fillStyle = body; rr(ctx, cx - w / 2, base - h, w, h, 30); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = cap; rr(ctx, cx - w / 2 - 4, base - h - 30, w + 8, 36, 14); ctx.fill();
      labelY = base - h + 20; labelW = w - 50; break;
    }
    default: { // toner / exfoliant bottle
      const w = 104; const h = 220;
      ctx.fillStyle = body; rr(ctx, cx - w / 2, base - h, w, h, 18); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = cap; rr(ctx, cx - 30, base - h - 46, 60, 50, 10); ctx.fill();
      labelY = base - h + 66; labelW = w - 24;
    }
  }
  // label with brand initials
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  rr(ctx, cx - labelW / 2, labelY, labelW, 52, 10); ctx.fill();
  ctx.fillStyle = C.ink;
  ctx.font = '600 26px Fraunces, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials(p.brand), cx, labelY + 27);
  ctx.restore();
}

function wrap(ctx, text, maxW, maxLines) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  words.forEach((w) => {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  });
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const cut = lines.slice(0, maxLines);
    let last = cut[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > maxW && last.length) last = last.slice(0, -1);
    cut[maxLines - 1] = `${last}…`;
    return cut;
  }
  return lines;
}

export async function drawCard(result) {
  try {
    await Promise.all(['600 150px Fraunces', '500 40px Inter', '600 40px Inter'].map((f) => document.fonts.load(f)));
  } catch { /* fonts are optional */ }
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const { profile, routine } = result;
  const items = routineProducts(routine);

  // background
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  blob(ctx, -40, -20, 300, C.pink, 1);
  blob(ctx, W + 90, H - 40, 250, C.pink, 2);
  blob(ctx, -60, H - 520, 150, C.tint, 3);
  sparkle(ctx, 930, 170, 34, C.pink);
  sparkle(ctx, 140, 700, 26, C.tint);
  sparkle(ctx, 960, 760, 18, C.pink);

  // heading
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.pink;
  ctx.font = '600 150px Fraunces, Georgia, serif';
  ctx.fillText('SkinMatch', W / 2, 330);
  ctx.fillStyle = C.tint;
  ctx.font = '500 52px Inter, system-ui, sans-serif';
  ctx.fillText('This is my skin match', W / 2, 420);

  // profile pill
  const type = skinTypeTitle(profile);
  ctx.font = '600 40px Inter, system-ui, sans-serif';
  const pw = Math.min(ctx.measureText(type).width + 90, W - 160);
  ctx.fillStyle = C.pinkDeep;
  rr(ctx, (W - pw) / 2, 480, pw, 84, 42); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(type, W / 2, 536);

  // shelf panel
  const px = 70; const py = 640; const pW = W - 140; const pH = 860;
  ctx.fillStyle = C.tint; rr(ctx, px, py, pW, pH, 56); ctx.fill();
  ctx.fillStyle = C.ink;
  ctx.font = '600 50px Fraunces, Georgia, serif';
  ctx.fillText('My routine', W / 2, py + 92);

  const perRow = items.length <= 3 ? items.length : Math.ceil(items.length / 2);
  const rows = items.length <= 3 ? 1 : 2;
  items.forEach((it, i) => {
    const r = Math.floor(i / perRow);
    const inRow = r === rows - 1 ? items.length - perRow * (rows - 1) : perRow;
    const col = i - r * perRow;
    const slot = pW / inRow;
    const cx = px + slot * col + slot / 2;
    // Two rows: smaller products and a taller gap, so the second row never covers the first row's names.
    const base = rows === 1 ? py + 560 : py + 370 + 350 * r;
    // shelf line
    ctx.fillStyle = 'rgba(217,132,154,0.35)';
    rr(ctx, px + 40, base - 4, pW - 80, 10, 5); ctx.fill();
    drawProduct(ctx, it.product, cx, base, i, rows === 1 ? 1.35 : 0.75);
    ctx.fillStyle = C.pinkDeep;
    ctx.font = '600 24px Inter, system-ui, sans-serif';
    ctx.fillText(it.label.toUpperCase(), cx, base + 48);
    ctx.fillStyle = C.ink;
    ctx.font = '500 24px Inter, system-ui, sans-serif';
    wrap(ctx, productName(it.product), slot - 30, rows === 1 ? 3 : 2)
      .forEach((ln, k) => ctx.fillText(ln, cx, base + 82 + k * 30));
  });

  // total + call to action
  ctx.fillStyle = C.tint;
  ctx.font = '500 40px Inter, system-ui, sans-serif';
  ctx.fillText(`${routine.am.length}-step morning · ${routine.pm.length}-step evening`, W / 2, 1590);
  ctx.fillStyle = C.pink;
  ctx.font = '600 56px Fraunces, Georgia, serif';
  ctx.fillText(`Whole routine: ${formatPrice(routine.total)}`, W / 2, 1670);

  ctx.fillStyle = C.pink;
  rr(ctx, 230, 1710, W - 460, 110, 55); ctx.fill();
  ctx.fillStyle = C.ink;
  ctx.font = '600 46px Inter, system-ui, sans-serif';
  ctx.fillText('Find your match', W / 2, 1780);

  // the short disclaimer, so it travels with the image
  ctx.fillStyle = C.tint;
  ctx.globalAlpha = 0.8;
  ctx.font = '400 24px Inter, system-ui, sans-serif';
  wrap(ctx, DISCLAIMER.short, W - 380, 2).forEach((ln, k) => ctx.fillText(ln, W / 2, 1862 + k * 32));
  ctx.globalAlpha = 1;
  return canvas;
}

function shareText(result) {
  const lines = [`My SkinMatch: ${skinTypeTitle(result.profile)}`];
  routineProducts(result.routine).forEach((it) => lines.push(`• ${it.label}: ${productName(it.product)}`));
  lines.push(`Whole routine: ${formatPrice(result.routine.total)}`, '', `Find your match: ${APP_URL}`);
  return lines.join('\n');
}

const toBlob = (canvas) => new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));

/** Opens the "Your SkinMatch" sheet. onClose runs after it closes. */
export async function openShareCard(result, { onClose } = {}) {
  const canvas = await drawCard(result);
  const url = canvas.toDataURL('image/png');
  const blob = await toBlob(canvas);
  const file = blob && typeof File === 'function' ? new File([blob], 'my-skinmatch.png', { type: 'image/png' }) : null;

  openSheet({
    title: 'Your SkinMatch',
    onClose,
    body: `
      <div class="share-card">
        <img class="share-img" src="${url}" alt="Your SkinMatch card: ${esc(skinTypeTitle(result.profile))}, ${routineProducts(result.routine).length} products, ${esc(formatPrice(result.routine.total))}">
        <p class="share-hint">Save it or send it to your friends – show them what matches your skin.</p>
        <div class="share-actions">
          <button type="button" class="btn btn-primary" data-share="friends">${ICONS.share}<span>Send to friends</span></button>
          <a class="btn btn-secondary" href="${url}" download="my-skinmatch.png" data-share="save">${ICONS.download}<span>Save image</span></a>
        </div>
        <p class="share-note" data-share="note" aria-live="polite"></p>
      </div>`,
    onMount(sheet) {
      const note = sheet.querySelector('[data-share="note"]');
      sheet.querySelector('[data-share="save"]').addEventListener('click', () => toast('Card saved'));
      sheet.querySelector('[data-share="friends"]').addEventListener('click', async () => {
        const text = shareText(result);
        try {
          // The picture itself where the phone can share files, the text otherwise.
          if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'My SkinMatch', text }); return; }
          if (navigator.share) { await navigator.share({ title: 'My SkinMatch', text }); return; }
        } catch (err) { if (err?.name === 'AbortError') return; }
        const ok = await copyText(text);
        note.textContent = ok
          ? 'Copied! Paste it into Messenger, WhatsApp or iMessage – and save the image to send it too.'
          : 'Copying did not work. Save the image instead.';
        if (ok) toast('Routine copied');
      });
    },
  });
}
