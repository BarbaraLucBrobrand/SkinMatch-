/* Shared UI helpers: icons, formatting, bottom sheet, toast, empty states, disclaimer. */

import { DISCLAIMER } from './content.js';

export const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export const formatPrice = (n) => `${Number(n).toFixed(2)} PLN`;
export const productName = (p) => `${p.brand} ${p.name}`;
export const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;
export const capitalise = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

export function joinList(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/* ---------- Dates (local time) ---------- */

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function dateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export const dayName = (d) => DAY_NAMES[d.getDay()];

export function formatDate(key, opts = { day: 'numeric', month: 'short' }) {
  return parseKey(key).toLocaleDateString('en-GB', opts);
}

/* ---------- Icons (line icons, 1.75 px stroke) ---------- */

const line = (paths, extra = '') =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"${extra}>${paths}</svg>`;

export const ICONS = {
  logo: `<svg viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <circle cx="10.5" cy="14" r="8.4" fill="none" stroke="#D9849A" stroke-width="2.2"/>
      <circle cx="17.5" cy="14" r="8.4" fill="none" stroke="currentColor" stroke-width="2.2"/>
    </svg>`,
  chevronLeft: line('<path d="M15 5l-7 7 7 7"/>'),
  chevronRight: line('<path d="M9 5l7 7-7 7"/>'),
  chevronDown: line('<path d="M6 9l6 6 6-6"/>'),
  check: `<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.2l2.3 2.3 4.7-5"/></svg>`,
  checkDark: line('<path d="M5 12.5l4.2 4.2L19 7"/>'),
  external: line('<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  alert: line('<path d="M10.3 3.9L2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>'),
  info: line('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>'),
  home: line('<path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>'),
  routine: line('<path d="M9 6h11"/><path d="M9 12h11"/><path d="M9 18h11"/><path d="M4 6l1 1 2-2"/><path d="M4 12l1 1 2-2"/><path d="M4 18l1 1 2-2"/>'),
  explore: line('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
  progress: line('<path d="M4 19h16"/><path d="M5 15l4-4 3 3 6-7"/>'),
  profile: line('<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>'),
  heart: line('<path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/>'),
  heartFilled: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="#D9849A" stroke="#D9849A" stroke-width="1.75" stroke-linejoin="round"><path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/></svg>`,
  bag: line('<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
  plus: line('<path d="M12 5v14"/><path d="M5 12h14"/>'),
  swap: line('<path d="M7 4L4 7l3 3"/><path d="M4 7h13"/><path d="M17 20l3-3-3-3"/><path d="M20 17H7"/>'),
  up: line('<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>'),
  down: line('<path d="M12 5v14"/><path d="M6 13l6 6 6-6"/>'),
  trash: line('<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 13h9l1-13"/>'),
  sun: line('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2"/><path d="M12 19.5v2"/><path d="M2.5 12h2"/><path d="M19.5 12h2"/><path d="M5.3 5.3l1.4 1.4"/><path d="M17.3 17.3l1.4 1.4"/><path d="M5.3 18.7l1.4-1.4"/><path d="M17.3 6.7l1.4-1.4"/>'),
  moon: line('<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/>'),
  close: line('<path d="M6 6l12 12"/><path d="M18 6L6 18"/>'),
  camera: line('<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  settings: line('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  book: line('<path d="M5 4.5h9.5A2.5 2.5 0 0 1 17 7v12.5H7.5A2.5 2.5 0 0 1 5 17z"/><path d="M5 17a2.5 2.5 0 0 1 2.5-2.5H17"/><path d="M19 7v13"/>'),
  calendar: line('<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16"/><path d="M8.5 3.5v4"/><path d="M15.5 3.5v4"/>'),
  shelf: line('<path d="M4 20h16"/><path d="M4 12h16"/><path d="M6.5 12V6h3v6"/><path d="M11.5 12V8h2.5v4"/><path d="M6.5 20v-5h3v5"/><path d="M14 20v-6h3.5v6"/>'),
  clock: line('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  bell: line('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
  sparkle: line('<path d="M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z"/>'),
  download: line('<path d="M12 4v11"/><path d="M7 10.5l5 5 5-5"/><path d="M5 20h14"/>'),
  filter: line('<path d="M4 6h16"/><path d="M7 12h10"/><path d="M10 18h4"/>'),
  user: line('<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>'),
  chat: line('<path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5z"/><path d="M8 10h8"/><path d="M8 13h5"/>'),
  share: line('<path d="M12 15V4"/><path d="M8 8l4-4 4 4"/><path d="M6 11H5v9h14v-9h-1"/>'),
};

export const logo = () => `<div class="logo">${ICONS.logo}<span>SkinMatch</span></div>`;

/* ---------- Product thumbnail placeholder ---------- */

const CATEGORY_COLOURS = {
  Cleanser: '#FCE8EC',
  Toner: '#EBD9C6',
  'Toner pad': '#EBD9C6',
  Serum: '#F4C2C2',
  Moisturiser: '#F3E4D3',
  Sunscreen: '#F6E0C4',
  'Eye care': '#E6D8C8',
  Exfoliant: '#EBD9C6',
  Treatment: '#F4C2C2',
  Mask: '#F4C2C2',
  Patch: '#FCE8EC',
};

export function thumb(product, size = '') {
  const colour = CATEGORY_COLOURS[product.category] || '#EBD9C6';
  return `<span class="thumb ${size}" style="--thumb:${colour}" aria-hidden="true">${esc(product.category.charAt(0))}</span>`;
}

/* ---------- Empty state ---------- */

export function emptyState({ text, action, href, actionAttr = '' }) {
  const button = href
    ? `<a class="btn btn-primary btn-compact" href="${href}">${esc(action)}</a>`
    : action ? `<button type="button" class="btn btn-primary btn-compact" ${actionAttr}>${esc(action)}</button>` : '';
  return `
    <div class="empty">
      <div class="empty-art" aria-hidden="true"><span class="empty-c1"></span><span class="empty-c2"></span></div>
      <p class="empty-text">${esc(text)}</p>
      ${button}
    </div>`;
}

/* ---------- Disclaimer ---------- */

/** The full disclaimer as paragraphs with the given class. */
export const disclaimerFull = (className) =>
  DISCLAIMER.full.map((t) => `<p class="${className}">${esc(t)}</p>`).join('');

/**
 * The short disclaimer with a button that opens the full text (wired once in app.js).
 * `before` / `after` add a screen-specific sentence so a screen keeps a single note.
 */
export function disclaimerNote({ before = '', after = '', className = 'disclaimer' } = {}) {
  const text = [before, DISCLAIMER.short, after].filter(Boolean).join(' ');
  return `
    <div class="${className}" role="note">
      <p>${esc(text)}</p>
      <button type="button" class="btn-text btn-text-sm" data-disclaimer>Read the full disclaimer</button>
    </div>`;
}

export function openDisclaimer() {
  openSheet({ title: DISCLAIMER.title, body: disclaimerFull('sheet-text') });
}

/* ---------- Screen header for full-screen pages ---------- */

export function backHeader(title, { label = 'Go back', right = '' } = {}) {
  return `
    <div class="page-top">
      <button type="button" class="icon-btn" data-action="back" aria-label="${esc(label)}">${ICONS.chevronLeft}</button>
      <p class="page-top-title">${esc(title)}</p>
      ${right || '<span class="spacer" aria-hidden="true"></span>'}
    </div>`;
}

/* ---------- Live region ---------- */

export function announce(message) {
  const el = document.getElementById('sr-status');
  if (!el) return;
  el.textContent = '';
  setTimeout(() => { el.textContent = message; }, 50);
}

/* ---------- Toast ---------- */

let toastTimer = null;
export function toast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2400);
}

/* ---------- Bottom sheet ---------- */

let sheetState = null;

function setBackgroundInert(on) {
  ['app', 'tabbar'].forEach((id) => {
    const el = document.getElementById(id);
    el.inert = on;
    if (on) el.setAttribute('aria-hidden', 'true'); else el.removeAttribute('aria-hidden');
  });
}

export function closeSheet() {
  if (!sheetState) return;
  const { root, opener, onKey, onClose } = sheetState;
  document.removeEventListener('keydown', onKey);
  root.classList.remove('is-open');
  sheetState = null;
  setTimeout(() => { if (!sheetState) { root.innerHTML = ''; root.hidden = true; } }, 200);
  setBackgroundInert(false);
  if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
  if (onClose) onClose();
}

/**
 * Opens a bottom sheet. `body` is an HTML string; `onMount(sheetEl)` wires events.
 */
export function openSheet({ title, body, onMount, onClose }) {
  // When one sheet opens another, focus later returns to the first sheet's opener.
  const opener = sheetState?.opener || document.activeElement;
  closeSheetNow();
  const root = document.getElementById('sheet-root');
  root.hidden = false;
  root.innerHTML = `
    <div class="sheet-backdrop" data-sheet-close></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-head">
        <h2 class="sheet-title" id="sheet-title" tabindex="-1">${esc(title)}</h2>
        <button type="button" class="icon-btn icon-btn-plain" data-sheet-close aria-label="Close">${ICONS.close}</button>
      </div>
      <div class="sheet-body">${body}</div>
    </div>`;
  const onKey = (e) => {
    if (e.key === 'Escape') closeSheet();
    if (e.key === 'Tab') trapFocus(e, root.querySelector('.sheet'));
  };
  document.addEventListener('keydown', onKey);
  root.querySelectorAll('[data-sheet-close]').forEach((el) => el.addEventListener('click', closeSheet));
  sheetState = { root, opener, onKey, onClose };
  setBackgroundInert(true);
  requestAnimationFrame(() => root.classList.add('is-open'));
  const sheet = root.querySelector('.sheet');
  if (onMount) onMount(sheet);
  root.querySelector('#sheet-title').focus({ preventScroll: true });
  return sheet;
}

function closeSheetNow() {
  if (!sheetState) return;
  const { root, onKey, onClose } = sheetState;
  document.removeEventListener('keydown', onKey);
  root.classList.remove('is-open');
  root.innerHTML = '';
  root.hidden = true;
  sheetState = null;
  if (onClose) onClose();
}

function trapFocus(e, container) {
  const items = [...container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter((el) => el.offsetParent !== null);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  const inside = items.includes(document.activeElement);
  if (e.shiftKey && (document.activeElement === first || !inside)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && (document.activeElement === last || !inside)) { e.preventDefault(); first.focus(); }
}

/** Confirmation sheet. Resolves true/false. */
export function confirmSheet({ title, text, confirm = 'Confirm', cancel = 'Cancel' }) {
  return new Promise((resolve) => {
    let answered = false;
    openSheet({
      // Escape, the backdrop and the close button all count as "cancel".
      onClose: () => { if (!answered) { answered = true; resolve(false); } },
      title,
      body: `
        <p class="sheet-text">${esc(text)}</p>
        <div class="sheet-actions">
          <button type="button" class="btn btn-primary" data-confirm>${esc(confirm)}</button>
          <button type="button" class="btn btn-secondary" data-cancel>${esc(cancel)}</button>
        </div>`,
      onMount(sheet) {
        sheet.querySelector('[data-confirm]').addEventListener('click', () => { answered = true; closeSheet(); resolve(true); });
        sheet.querySelector('[data-cancel]').addEventListener('click', () => { answered = true; closeSheet(); resolve(false); });
      },
    });
  });
}

/* ---------- Clipboard ---------- */

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    area.remove();
    return ok;
  }
}
