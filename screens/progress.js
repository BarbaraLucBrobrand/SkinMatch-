/* Progress – daily check-in, 30-day skin score chart, calendar, photo timeline, insights. */

import {
  esc, ICONS, emptyState, dateKey, parseKey, addDays, formatDate, toast, announce,
} from '../ui.js';
import { dayLevel, lastDays } from '../model.js';
import { savePhoto, getPhoto, deletePhoto, resizeImage } from '../storage.js';

export const tabs = true;
export const title = () => 'Progress';

const TAGS = ['breakout', 'oily', 'dry', 'red', 'irritated', 'glowing', 'calm'];
const SCORE_WORDS = ['', 'Bad', 'Not great', 'Okay', 'Good', 'Great'];
const SCORE_COLOURS = ['', '#FCE8EC', '#F8D6DA', '#F4C2C2', '#E8A3B2', '#D9849A'];

function draftFor(ctx) {
  const key = dateKey();
  const s = ctx.session;
  if (!s.checkinDraft || s.checkinDraft.date !== key) {
    const saved = ctx.store.checkins[key];
    s.checkinDraft = saved
      ? { date: key, ...JSON.parse(JSON.stringify(saved)) }
      : { date: key, score: 0, tags: [], note: '', photoId: null };
  }
  return s.checkinDraft;
}

/* ---------- Check-in ---------- */

function checkinHtml(ctx) {
  const today = dateKey();
  const saved = ctx.store.checkins[today];
  const editing = ctx.session.openCheckin || !saved;
  if (!editing) {
    return `
      <div class="card" id="checkin">
        <div class="streak-head">
          <h2 class="card-heading" id="checkin-title" tabindex="-1">Today's check-in</h2>
          <button type="button" class="btn-text btn-text-sm" data-ci="edit">Edit</button>
        </div>
        <p class="ci-summary"><span class="ci-score" style="--ci:${SCORE_COLOURS[saved.score]}">${saved.score}</span>
        <span>${esc(SCORE_WORDS[saved.score])}${saved.tags.length ? ` · ${esc(saved.tags.join(', '))}` : ''}</span></p>
        ${saved.note ? `<p class="card-text">${esc(saved.note)}</p>` : ''}
        ${saved.photoId ? `<p class="card-text">${ICONS.camera} Photo saved on this device.</p>` : ''}
      </div>`;
  }
  const d = draftFor(ctx);
  return `
    <div class="card" id="checkin">
      <h2 class="card-heading" id="checkin-title" tabindex="-1">Daily check-in</h2>
      <p class="card-text">Takes 10 seconds. How does your skin feel today?</p>
      <div class="ci-scale" role="radiogroup" aria-label="Skin feeling from 1 (bad) to 5 (great)">
        ${[1, 2, 3, 4, 5].map((n) => `
          <button type="button" class="ci-dot${d.score === n ? ' is-on' : ''}" role="radio" aria-checked="${d.score === n}"
            data-score="${n}" data-key="ci-${n}" aria-label="${n} – ${SCORE_WORDS[n]}" style="--ci:${SCORE_COLOURS[n]}">${n}</button>`).join('')}
      </div>
      <div class="ci-ends" aria-hidden="true"><span>Bad</span><span>Great</span></div>
      <p class="field-label">Tags</p>
      <div class="ci-tags" role="group" aria-label="Tags">
        ${TAGS.map((t) => `<button type="button" class="filter-chip${d.tags.includes(t) ? ' is-on' : ''}" data-tag="${t}" aria-pressed="${d.tags.includes(t)}" data-key="tag-${t}">${t}</button>`).join('')}
      </div>
      <label class="field-label" for="ci-note">Note <span class="optional">(optional)</span></label>
      <textarea class="field field-area" id="ci-note" maxlength="280" rows="2" placeholder="Anything new? Weather, sleep, a new product…">${esc(d.note)}</textarea>
      <div class="ci-photo">
        <label class="btn btn-secondary btn-compact file-btn">
          ${ICONS.camera}<span>${d.photoId ? 'Change photo' : 'Add a photo'}</span>
          <input type="file" accept="image/*" id="ci-file" class="visually-hidden">
        </label>
        ${d.photoId ? '<button type="button" class="btn-text btn-text-sm" data-ci="nophoto">Remove photo</button>' : ''}
      </div>
      <p class="hint">Photos stay on this device and are never uploaded.</p>
      <button type="button" class="btn btn-primary" data-ci="save" ${d.score ? '' : 'disabled'}>Save check-in</button>
    </div>`;
}

/* ---------- Chart ---------- */

function chartHtml(ctx) {
  const days = lastDays(30);
  const points = days.map((d, i) => ({ i, key: dateKey(d), c: ctx.store.checkins[dateKey(d)] })).filter((x) => x.c);
  if (!points.length) {
    return `<div class="card"><h2 class="card-heading">Skin score</h2>
      ${emptyState({ text: 'Your 30-day skin score chart starts with your first check-in.' })}</div>`;
  }
  const W = 320; const H = 150; const L = 26; const R = 8; const T = 10; const B = 24;
  const x = (i) => L + (i * (W - L - R)) / 29;
  const y = (s) => T + ((5 - s) * (H - T - B)) / 4;

  // Break the line where a day is missing.
  const segments = [];
  let seg = [];
  points.forEach((p, n) => {
    if (n && p.i !== points[n - 1].i + 1) { segments.push(seg); seg = []; }
    seg.push(p);
  });
  segments.push(seg);

  const keys = new Set(days.map(dateKey));
  const events = ctx.store.history.filter((h) => keys.has(h.date) && ['swap', 'add', 'routine_saved', 'new_routine'].includes(h.action));
  const eventDays = [...new Set(events.map((e) => e.date))];
  const avg = points.reduce((s, p) => s + p.c.score, 0) / points.length;

  return `
    <div class="card">
      <h2 class="card-heading">Skin score</h2>
      <p class="card-text">Last 30 days · average ${avg.toFixed(1)} of 5</p>
      <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Skin score over the last 30 days: ${points.length} check-ins, average ${avg.toFixed(1)} out of 5.">
        ${[1, 2, 3, 4, 5].map((s) => `<line x1="${L}" x2="${W - R}" y1="${y(s)}" y2="${y(s)}" class="chart-grid"/><text x="${L - 8}" y="${y(s) + 4}" class="chart-axis" text-anchor="end">${s}</text>`).join('')}
        ${eventDays.map((k) => {
          const i = days.findIndex((d) => dateKey(d) === k);
          return `<line x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H - B}" class="chart-event"/><rect x="${x(i) - 3.5}" y="${T - 4}" width="7" height="7" transform="rotate(45 ${x(i)} ${T - 0.5})" class="chart-event-mark"><title>Routine changed on ${formatDate(k)}</title></rect>`;
        }).join('')}
        ${segments.map((sg) => `<polyline class="chart-line" points="${sg.map((p) => `${x(p.i)},${y(p.c.score)}`).join(' ')}"/>`).join('')}
        ${points.map((p) => `<circle cx="${x(p.i)}" cy="${y(p.c.score)}" r="3.5" class="chart-dot"><title>${formatDate(p.key)}: ${p.c.score}</title></circle>`).join('')}
        <text x="${L}" y="${H - 6}" class="chart-axis">${formatDate(dateKey(days[0]))}</text>
        <text x="${W - R}" y="${H - 6}" class="chart-axis" text-anchor="end">Today</text>
      </svg>
      <p class="chart-legend"><span class="legend-line" aria-hidden="true"></span>Skin score
      <span class="legend-mark" aria-hidden="true"></span>Product added or swapped</p>
    </div>`;
}

/* ---------- Calendar ---------- */

function calendarHtml(ctx) {
  const base = ctx.session.calMonth ? parseKey(ctx.session.calMonth) : new Date();
  const first = new Date(base.getFullYear(), base.getMonth(), 1);
  const daysInMonth = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const todayKey = dateKey();
  const cells = [];
  for (let i = 0; i < offset; i += 1) cells.push('<li class="cal-cell is-blank" aria-hidden="true"></li>');
  for (let d = 1; d <= daysInMonth; d += 1) {
    const key = dateKey(new Date(base.getFullYear(), base.getMonth(), d));
    const c = ctx.store.checkins[key];
    const level = dayLevel(ctx.store, key);
    const parts = [formatDate(key, { day: 'numeric', month: 'long' })];
    parts.push(level === 2 ? 'both routines done' : level === 1 ? 'one routine done' : 'no routine done');
    if (c) parts.push(`skin score ${c.score}`);
    cells.push(`<li class="cal-cell${key === todayKey ? ' is-today' : ''}"${c ? ` style="--ci:${SCORE_COLOURS[c.score]}"` : ''}>
      <span aria-hidden="true">${d}</span>
      <span class="cal-dot level-${level}" aria-hidden="true"></span>
      <span class="visually-hidden">${parts.join(', ')}</span>
    </li>`);
  }
  const monthName = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  return `
    <div class="card">
      <div class="cal-head">
        <button type="button" class="icon-btn icon-btn-sm" data-cal="-1" aria-label="Previous month" data-key="cal-prev">${ICONS.chevronLeft}</button>
        <h2 class="card-heading" aria-live="polite">${monthName}</h2>
        <button type="button" class="icon-btn icon-btn-sm" data-cal="1" aria-label="Next month" data-key="cal-next">${ICONS.chevronRight}</button>
      </div>
      <ul class="cal-week" aria-hidden="true">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => `<li>${d}</li>`).join('')}</ul>
      <ul class="cal-grid" aria-label="${monthName}">${cells.join('')}</ul>
      <p class="chart-legend"><span class="cal-dot level-2" aria-hidden="true"></span>Both routines
      <span class="cal-dot level-1" aria-hidden="true"></span>One routine
      <span class="legend-swatch" aria-hidden="true"></span>Deeper pink = better skin score</p>
    </div>`;
}

/* ---------- Photos ---------- */

function photosHtml(ctx) {
  const withPhotos = Object.entries(ctx.store.checkins)
    .filter(([, c]) => c.photoId)
    .sort(([a], [b]) => a.localeCompare(b));
  if (!withPhotos.length) {
    return `<div class="card"><h2 class="card-heading">Photo timeline</h2>
      ${emptyState({ text: 'Add a photo to a check-in to compare your skin over time.' })}</div>`;
  }
  const keys = withPhotos.map(([k]) => k);
  const sel = ctx.session.photoPick || {};
  const a = keys.includes(sel.a) ? sel.a : keys[0];
  const b = keys.includes(sel.b) ? sel.b : keys[keys.length - 1];
  // Round to whole days first so clock changes don't shift the week number.
  const week = (k) => Math.floor(Math.round((parseKey(k) - parseKey(keys[0])) / 86400000) / 7) + 1;
  const opts = (cur) => keys.map((k) => `<option value="${k}"${k === cur ? ' selected' : ''}>Week ${week(k)} · ${formatDate(k)}</option>`).join('');
  return `
    <div class="card">
      <h2 class="card-heading">Photo timeline</h2>
      ${keys.length < 2 ? '<p class="card-text">Add one more photo to compare two days side by side.</p>' : ''}
      <div class="compare">
        <figure>
          <img data-photo="${esc(ctx.store.checkins[a].photoId)}" alt="Skin photo from ${formatDate(a)}">
          ${keys.length > 1 ? `<label class="visually-hidden" for="ph-a">First photo</label><select class="select" id="ph-a" data-ph="a">${opts(a)}</select>` : `<figcaption>${formatDate(a)}</figcaption>`}
        </figure>
        ${keys.length > 1 ? `<figure>
          <img data-photo="${esc(ctx.store.checkins[b].photoId)}" alt="Skin photo from ${formatDate(b)}">
          <label class="visually-hidden" for="ph-b">Second photo</label><select class="select" id="ph-b" data-ph="b">${opts(b)}</select>
        </figure>` : ''}
      </div>
    </div>`;
}

/* ---------- Insights ---------- */

const avgOf = (list) => list.reduce((s, c) => s + c.score, 0) / list.length;

function insights(ctx) {
  const { checkins, history } = ctx.store;
  const entries = Object.entries(checkins).sort(([a], [b]) => a.localeCompare(b));
  const out = [];
  const today = new Date();
  const lastN = (n, from = 0) => lastDays(n, addDays(today, -from)).map((d) => checkins[dateKey(d)]).filter(Boolean);

  const week = lastN(7);
  const breakouts = week.filter((c) => c.tags.includes('breakout')).length;
  if (breakouts >= 4) {
    out.push(`Breakouts were tagged on ${breakouts} of the last 7 days – if this continues, consider seeing a dermatologist.`);
  }

  const change = [...history].reverse().find((h) => (h.action === 'swap' || h.action === 'add') && h.to);
  if (change) {
    const before = entries.filter(([k]) => k < change.date).slice(-14).map(([, c]) => c);
    const after = entries.filter(([k]) => k >= change.date).slice(0, 14).map(([, c]) => c);
    if (before.length >= 3 && after.length >= 3) {
      const diff = avgOf(after) - avgOf(before);
      const p = ctx.byId[change.to];
      if (p && Math.abs(diff) >= 0.3) {
        out.push(`Your skin score is ${diff > 0 ? 'up' : 'down'} ${Math.abs(diff).toFixed(1)} since you added ${p.name} (${p.id}).`);
      }
    }
  }

  const prev = lastN(7, 7);
  if (week.length >= 3 && prev.length >= 3) {
    const diff = avgOf(week) - avgOf(prev);
    if (Math.abs(diff) >= 0.3) out.push(`This week your average skin score is ${diff > 0 ? 'up' : 'down'} ${Math.abs(diff).toFixed(1)} compared with last week.`);
    else out.push('Your skin score is steady compared with last week.');
  }

  const counts = {};
  lastN(14).forEach((c) => c.tags.forEach((t) => { counts[t] = (counts[t] || 0) + 1; }));
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= 3) out.push(`"${top[0]}" is your most common tag in the last two weeks (${top[1]} days).`);

  if (ctx.store.routine) {
    const done = lastDays(7).reduce((s, d) => s + dayLevel(ctx.store, dateKey(d)), 0);
    out.push(`You finished ${done} of 14 routines in the last 7 days.`);
  }
  return out;
}

function insightsHtml(ctx) {
  const n = Object.keys(ctx.store.checkins).length;
  if (n < 7) {
    return `<div class="card">
      <h2 class="card-heading">Insights</h2>
      <p class="card-text">Insights appear after 7 check-ins. You have ${n} so far.</p>
      <div class="mini-bar" role="progressbar" aria-label="Check-ins towards insights" aria-valuemin="0" aria-valuemax="7" aria-valuenow="${n}"><span style="width:${(n / 7) * 100}%"></span></div>
    </div>`;
  }
  return `<div class="card">
    <h2 class="card-heading">Insights</h2>
    <ul class="fit-list">${insights(ctx).map((t) => `<li class="fit-bad">${ICONS.sparkle}<span>${esc(t)}</span></li>`).join('')}</ul>
    <p class="hint">Simple patterns from your own check-ins – not a diagnosis.</p>
  </div>`;
}

/* ---------- Screen ---------- */

export function render(ctx) {
  return `
    <section class="screen screen-tab">
      <header class="home-head">
        <h1 class="page-title" tabindex="-1" data-focus>Progress</h1>
        <p class="page-sub">Track how your skin feels and what works.</p>
      </header>
      ${checkinHtml(ctx)}
      ${chartHtml(ctx)}
      ${calendarHtml(ctx)}
      ${photosHtml(ctx)}
      ${insightsHtml(ctx)}
    </section>`;
}

export function mount(root, ctx) {
  const { store, session } = ctx;
  const today = dateKey();

  if (session.openCheckin) {
    requestAnimationFrame(() => root.querySelector('#checkin')?.scrollIntoView({ block: 'start' }));
  }

  root.querySelector('[data-ci="edit"]')?.addEventListener('click', () => {
    session.openCheckin = true;
    session.checkinDraft = null;
    ctx.focusAfter('checkin-title');
    ctx.rerender();
  });

  root.querySelectorAll('[data-score]').forEach((b) => b.addEventListener('click', () => {
    draftFor(ctx).score = Number(b.dataset.score);
    ctx.rerender();
  }));
  // Arrow keys move through the 1–5 scale like a radio group.
  root.querySelector('.ci-scale')?.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const d = draftFor(ctx);
    const step = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1;
    d.score = Math.min(5, Math.max(1, (d.score || 3) + step));
    ctx.rerender();
    root.ownerDocument.querySelector(`[data-key="ci-${d.score}"]`)?.focus();
  });
  root.querySelectorAll('[data-tag]').forEach((b) => b.addEventListener('click', () => {
    const d = draftFor(ctx);
    const t = b.dataset.tag;
    d.tags = d.tags.includes(t) ? d.tags.filter((x) => x !== t) : [...d.tags, t];
    ctx.rerender();
  }));
  root.querySelector('#ci-note')?.addEventListener('input', (e) => { draftFor(ctx).note = e.target.value; });

  root.querySelector('#ci-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const blob = await resizeImage(file);
      // A new id per upload, so an unsaved change never overwrites the saved photo.
      const id = `photo-${today}-${Date.now()}`;
      await savePhoto(id, blob);
      const d = draftFor(ctx);
      if (d.photoId && d.photoId !== store.checkins[today]?.photoId) await deletePhoto(d.photoId).catch(() => {});
      d.photoId = id;
      toast('Photo saved on this device');
      ctx.rerender();
    } catch {
      toast("Couldn't save the photo on this device");
    }
  });
  root.querySelector('[data-ci="nophoto"]')?.addEventListener('click', async () => {
    const d = draftFor(ctx);
    if (d.photoId && !store.checkins[today]?.photoId) await deletePhoto(d.photoId).catch(() => {});
    d.photoId = null;
    ctx.rerender();
  });

  root.querySelector('[data-ci="save"]')?.addEventListener('click', async () => {
    const d = draftFor(ctx);
    const previous = store.checkins[today];
    if (previous?.photoId && previous.photoId !== d.photoId) await deletePhoto(previous.photoId).catch(() => {});
    store.checkins[today] = { score: d.score, tags: d.tags, note: d.note.trim(), photoId: d.photoId };
    ctx.save();
    session.openCheckin = false;
    session.checkinDraft = null;
    ctx.focusAfter('checkin-title');
    ctx.rerender();
    toast('Check-in saved');
    announce('Check-in saved. Your chart and calendar are updated.');
  });

  root.querySelectorAll('[data-cal]').forEach((b) => b.addEventListener('click', () => {
    const base = session.calMonth ? parseKey(session.calMonth) : new Date();
    session.calMonth = dateKey(new Date(base.getFullYear(), base.getMonth() + Number(b.dataset.cal), 1));
    ctx.rerender();
  }));

  root.querySelectorAll('[data-ph]').forEach((s) => s.addEventListener('change', () => {
    session.photoPick = { ...(session.photoPick || {}), [s.dataset.ph]: s.value };
    ctx.rerender();
  }));

  // Load stored photos from IndexedDB.
  root.querySelectorAll('img[data-photo]').forEach(async (img) => {
    try {
      const blob = await getPhoto(img.dataset.photo);
      if (blob) {
        const url = URL.createObjectURL(blob);
        img.src = url;
        img.addEventListener('load', () => URL.revokeObjectURL(url), { once: true });
      }
    } catch { /* photo storage unavailable */ }
  });
}
