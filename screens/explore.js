/* Explore – catalogue with search, filters, sorting and match %. */

import { esc, ICONS, thumb, formatPrice, emptyState, openSheet, closeSheet, plural } from '../ui.js';
import { matchPercent, exclusionReason, baseScore, CONCERN_LABELS } from '../matching.js';
import { CATEGORIES, SKIN_TYPES, usableAM, usablePM } from '../data.js';
import { routineIds } from '../model.js';

export const tabs = true;
export const title = () => 'Explore';

export const MAX_PRICE = 300;
const CONCERNS = ['acne_blemishes', 'pores_blackheads', 'oiliness', 'pigmentation', 'dullness', 'texture', 'dryness', 'barrier', 'sensitivity_redness', 'fine_lines', 'eye_area', 'sun_protection', 'makeup_removal'];

const label = (c) => CONCERN_LABELS[c].charAt(0).toUpperCase() + CONCERN_LABELS[c].slice(1);

function filtered(ctx) {
  const f = ctx.session.explore;
  const needle = f.q.trim().toLowerCase();
  const profile = ctx.profile();
  let list = ctx.products.filter((p) => {
    if (needle && !`${p.brand} ${p.name} ${p.keyIngredients}`.toLowerCase().includes(needle)) return false;
    if (f.category && p.category !== f.category) return false;
    if (f.skinType && !p.skinTypes.includes(f.skinType) && !p.skinTypes.includes('all')) return false;
    if (f.concern && !p.concerns.includes(f.concern)) return false;
    if (f.maxPrice < MAX_PRICE && p.price > f.maxPrice) return false;
    if (f.time === 'AM' && !usableAM(p)) return false;
    if (f.time === 'PM' && !usablePM(p)) return false;
    if (f.noRetinoids && p.retinoid) return false;
    if (f.noAcids && p.acid) return false;
    return true;
  });
  const pct = (p) => matchPercent(p, profile, ctx.products) ?? -1;
  const sorters = {
    match: (a, b) => (profile ? pct(b) - pct(a) : 0) || a.price - b.price || a.id.localeCompare(b.id),
    'price-asc': (a, b) => a.price - b.price || a.id.localeCompare(b.id),
    'price-desc': (a, b) => b.price - a.price || a.id.localeCompare(b.id),
  };
  list = list.sort(sorters[f.sort] || sorters.match);
  return list;
}

export function productCard(p, ctx) {
  const profile = ctx.profile();
  const reason = exclusionReason(p, profile);
  const pct = matchPercent(p, profile, ctx.products);
  return `
    <li>
      <a class="prod-card" href="#product-${esc(p.id)}">
        ${thumb(p)}
        <span class="prod-text">
          <span class="prod-brand">${esc(p.brand)}</span>
          <span class="prod-name">${esc(p.name)}</span>
          <span class="prod-meta">${formatPrice(p.price)} · ${esc(p.size)}</span>
          ${reason ? `<span class="badge badge-no">Not recommended for you</span><span class="prod-why">${esc(reason)}</span>`
            : pct !== null ? `<span class="badge">${pct}% match</span>` : ''}
        </span>
      </a>
    </li>`;
}

function resultsHtml(ctx) {
  const list = filtered(ctx);
  if (!list.length) {
    return emptyState({ text: 'No products match these filters.', action: 'Clear filters', actionAttr: 'data-clear' });
  }
  return `
    <p class="results-count" role="status">${plural(list.length, 'product')}</p>
    <ul class="prod-list">${list.map((p) => productCard(p, ctx)).join('')}</ul>`;
}

export function render(ctx) {
  const f = ctx.session.explore;
  const profile = ctx.profile();
  const any = f.category || f.skinType || f.concern || f.maxPrice < MAX_PRICE || f.time || f.noRetinoids || f.noAcids;

  const chip = (key, text, on, extra = '') =>
    `<button type="button" class="filter-chip${on ? ' is-on' : ''}" data-filter="${key}" data-key="f-${key}" ${extra}>${esc(text)}${['category', 'skinType', 'concern', 'price'].includes(key) ? ICONS.chevronDown : ''}</button>`;

  let recommended = '';
  if (profile) {
    const inRoutine = new Set(routineIds(ctx.store.routine));
    const top = ctx.products
      .filter((p) => !inRoutine.has(p.id) && !exclusionReason(p, profile))
      .map((p) => ({ p, pct: matchPercent(p, profile, ctx.products), score: baseScore(p, profile) }))
      .sort((a, b) => b.pct - a.pct || b.score - a.score || a.p.price - b.p.price)
      .slice(0, 6);
    recommended = `
      <h2 class="section-title">Recommended for you</h2>
      <ul class="carousel" aria-label="Recommended for you">
        ${top.map(({ p, pct }) => `
          <li><a class="rec-card" href="#product-${esc(p.id)}">
            ${thumb(p, 'thumb-lg')}
            <span class="prod-brand">${esc(p.brand)}</span>
            <span class="prod-name">${esc(p.name)}</span>
            <span class="prod-meta">${formatPrice(p.price)}</span>
            <span class="badge">${pct}% match</span>
          </a></li>`).join('')}
      </ul>`;
  }

  return `
    <section class="screen screen-tab">
      <header class="home-head">
        <h1 class="page-title" tabindex="-1" data-focus>Explore</h1>
        <p class="page-sub">${ctx.products.length} products · prices in PLN</p>
      </header>

      <label class="visually-hidden" for="explore-search">Search by brand, product or ingredient</label>
      <div class="search-box">${ICONS.explore}<input id="explore-search" class="field field-search" type="search" value="${esc(f.q)}" placeholder="Brand, product or ingredient" autocomplete="off"></div>

      <div class="chip-scroll" role="group" aria-label="Filters">
        ${chip('category', f.category || 'Category', Boolean(f.category))}
        ${chip('skinType', f.skinType ? `${f.skinType.charAt(0).toUpperCase()}${f.skinType.slice(1)} skin` : 'Skin type', Boolean(f.skinType))}
        ${chip('concern', f.concern ? label(f.concern) : 'Concern', Boolean(f.concern))}
        ${chip('price', f.maxPrice < MAX_PRICE ? `Up to ${f.maxPrice} PLN` : 'Price', f.maxPrice < MAX_PRICE)}
        ${chip('time', f.time === 'AM' ? 'Morning' : f.time === 'PM' ? 'Evening' : 'AM / PM', Boolean(f.time), `aria-label="${f.time === 'AM' ? 'Morning' : f.time === 'PM' ? 'Evening' : 'AM / PM'} – time of day filter, tap to change"`)}
        ${chip('noRetinoids', 'No retinoids', f.noRetinoids, `aria-pressed="${f.noRetinoids}"`)}
        ${chip('noAcids', 'No acids', f.noAcids, `aria-pressed="${f.noAcids}"`)}
      </div>

      <div class="sort-row">
        ${any ? '<button type="button" class="btn-text btn-text-sm" data-clear>Clear filters</button>' : '<span></span>'}
        <label class="sort-label">Sort
          <select class="select" id="explore-sort">
            ${profile ? `<option value="match"${f.sort === 'match' ? ' selected' : ''}>Best match</option>` : `<option value="match"${f.sort === 'match' ? ' selected' : ''}>Default</option>`}
            <option value="price-asc"${f.sort === 'price-asc' ? ' selected' : ''}>Price: low to high</option>
            <option value="price-desc"${f.sort === 'price-desc' ? ' selected' : ''}>Price: high to low</option>
          </select>
        </label>
      </div>

      ${!f.q && !any ? recommended : ''}

      <div id="explore-results">${resultsHtml(ctx)}</div>
      <p class="disclaimer">Match % compares products within the same category for your profile. Cosmetic guidance, not medical advice.</p>
    </section>`;
}

function optionSheet(ctx, key, titleText, options) {
  const f = ctx.session.explore;
  openSheet({
    title: titleText,
    body: `<ul class="option-list">
      ${options.map((o) => `<li><button type="button" class="option${f[key] === o.value ? ' is-on' : ''}" data-value="${esc(o.value)}" aria-pressed="${f[key] === o.value}">
        <span>${esc(o.text)}</span>${f[key] === o.value ? ICONS.checkDark : ''}</button></li>`).join('')}
    </ul>`,
    onMount(sheet) {
      sheet.querySelectorAll('[data-value]').forEach((b) => b.addEventListener('click', () => {
        f[key] = b.dataset.value;
        closeSheet();
        ctx.rerender();
      }));
    },
  });
}

export function mount(root, ctx) {
  const f = ctx.session.explore;
  const results = root.querySelector('#explore-results');

  const wireClear = () => root.querySelectorAll('[data-clear]').forEach((b) => b.addEventListener('click', () => {
    Object.assign(f, { q: '', category: '', skinType: '', concern: '', maxPrice: MAX_PRICE, time: '', noRetinoids: false, noAcids: false });
    ctx.focusAfter('explore-search');
    ctx.rerender();
  }));
  wireClear();

  root.querySelector('#explore-search').addEventListener('input', (e) => {
    f.q = e.target.value;
    results.innerHTML = resultsHtml(ctx);
    wireClear();
  });
  root.querySelector('#explore-sort').addEventListener('change', (e) => {
    f.sort = e.target.value;
    ctx.rerender();
  });

  root.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => {
    const key = b.dataset.filter;
    if (key === 'category') {
      optionSheet(ctx, 'category', 'Category', [{ value: '', text: 'All categories' }, ...CATEGORIES.map((c) => ({ value: c, text: c }))]);
    } else if (key === 'skinType') {
      optionSheet(ctx, 'skinType', 'Skin type', [{ value: '', text: 'All skin types' }, ...SKIN_TYPES.map((t) => ({ value: t, text: `${t.charAt(0).toUpperCase()}${t.slice(1)} skin` }))]);
    } else if (key === 'concern') {
      optionSheet(ctx, 'concern', 'Concern', [{ value: '', text: 'All concerns' }, ...CONCERNS.map((c) => ({ value: c, text: label(c) }))]);
    } else if (key === 'price') {
      openSheet({
        title: 'Price',
        body: `
          <label class="field-label" for="price-range">Up to <span id="price-out">${f.maxPrice}</span> PLN</label>
          <input id="price-range" class="range" type="range" min="0" max="${MAX_PRICE}" step="5" value="${f.maxPrice}">
          <div class="range-ends" aria-hidden="true"><span>0 PLN</span><span>${MAX_PRICE} PLN</span></div>
          <button type="button" class="btn btn-primary" data-apply>Show products</button>`,
        onMount(sheet) {
          const range = sheet.querySelector('#price-range');
          range.addEventListener('input', () => { sheet.querySelector('#price-out').textContent = range.value; });
          sheet.querySelector('[data-apply]').addEventListener('click', () => {
            f.maxPrice = Number(range.value);
            closeSheet();
            ctx.rerender();
          });
        },
      });
    } else if (key === 'time') {
      f.time = f.time === '' ? 'AM' : f.time === 'AM' ? 'PM' : '';
      ctx.rerender();
    } else {
      f[key] = !f[key];
      ctx.rerender();
    }
  }));
}
