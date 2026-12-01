/* Product detail. */

import {
  esc, ICONS, thumb, formatPrice, productName, backHeader, openSheet, closeSheet, toast, emptyState,
} from '../ui.js';
import {
  matchPercent, exclusionReason, isSafetyExcluded, fitReasons, similarProducts, CONCERN_LABELS,
} from '../matching.js';
import { timeLabel, usableAM, usablePM } from '../data.js';
import { glossaryFor } from '../content.js';
import { addToRoutine, setOwned } from './routine.js';
import { productCard } from './explore.js';

const TREATMENT_CATEGORIES = ['Serum', 'Toner', 'Toner pad', 'Exfoliant', 'Treatment'];

export const title = (ctx, id) => ctx.byId[id]?.name || 'Product';
export const backFallback = () => '#explore';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function render(ctx, id) {
  const p = ctx.byId[id];
  if (!p) {
    return `
      <section class="screen screen-page">
        ${backHeader('Product')}
        <h1 class="visually-hidden" tabindex="-1" data-focus>Product not found</h1>
        ${emptyState({ text: "We couldn't find this product in our catalogue.", action: 'Explore products', href: '#explore' })}
      </section>`;
  }
  const { store } = ctx;
  const profile = ctx.profile();
  const pct = matchPercent(p, profile, ctx.products);
  const reason = exclusionReason(p, profile);
  const { good, bad } = fitReasons(p, profile);
  const fav = store.favourites.includes(p.id);
  const owned = store.shelf.includes(p.id);
  const listed = store.shopping.includes(p.id);

  const ingredientChips = p.ingredients.map((ing) => {
    const entry = glossaryFor(ing)[0];
    return entry
      ? `<li><a class="tag tag-link" href="#glossary-${esc(entry.id)}">${esc(ing)}</a></li>`
      : `<li><span class="tag">${esc(ing)}</span></li>`;
  }).join('');

  const similar = similarProducts(p, ctx.products);

  return `
    <section class="screen screen-page">
      ${backHeader(p.category)}
      <div class="pd-head">
        ${thumb(p, 'thumb-xl')}
        <p class="prod-brand">${esc(p.brand)}</p>
        <h1 class="pd-title" tabindex="-1" data-focus>${esc(p.name)}</h1>
        <p class="pd-price">${formatPrice(p.price)} <span>· ${esc(p.size)}</span></p>
        <ul class="tags" aria-label="Details">
          <li><span class="tag">${esc(p.category)}</span></li>
          <li><span class="tag">${esc(timeLabel(p.time))}</span></li>
        </ul>
        ${reason ? `<p class="badge badge-no badge-lg">Not recommended for you</p>` : pct !== null ? `<p class="badge badge-lg">${pct}% match</p>` : ''}
      </div>

      ${profile ? `
      <div class="card">
        ${good.length ? `<h2 class="card-heading">Why it fits you</h2>
        <ul class="fit-list">${good.map((g) => `<li class="fit-good">${ICONS.checkDark}<span>${esc(g)}</span></li>`).join('')}</ul>` : ''}
        ${bad.length ? `<h2 class="card-heading${good.length ? ' mt' : ''}">Why it might not</h2>
        <ul class="fit-list">${bad.map((b) => `<li class="fit-bad">${ICONS.info}<span>${esc(b)}</span></li>`).join('')}</ul>` : ''}
      </div>` : `
      <div class="card"><p class="card-text">Take the quiz to see how well this product matches your skin.</p>
      <button type="button" class="btn-text" data-pd="quiz">Take the quiz</button></div>`}

      <div class="pd-section">
        <h2 class="section-title">What it does</h2>
        <p class="pd-text">${esc(p.mainFunction)}.</p>
      </div>
      <div class="pd-section">
        <h2 class="section-title">Key ingredients</h2>
        <ul class="tags">${ingredientChips}</ul>
      </div>
      <div class="pd-section">
        <h2 class="section-title">Targets</h2>
        <ul class="tags">${p.concerns.map((c) => `<li><span class="tag">${esc(cap(CONCERN_LABELS[c] || c))}</span></li>`).join('')}</ul>
      </div>
      <div class="pd-section">
        <h2 class="section-title">Skin types</h2>
        <ul class="tags">${p.skinTypes.map((t) => `<li><span class="tag">${t === 'all' ? 'All skin types' : esc(cap(t))}</span></li>`).join('')}</ul>
      </div>

      <div class="pd-actions">
        <button type="button" class="btn btn-primary" data-pd="add" data-key="pd-add" ${isSafetyExcluded(p, profile) ? 'disabled aria-describedby="pd-blocked"' : ''}>${ICONS.plus}<span>Add to routine</span></button>
        ${isSafetyExcluded(p, profile) ? `<p class="alt-note" id="pd-blocked">${ICONS.alert}<span>${esc(reason)}</span></p>` : ''}
        <div class="pd-row">
          <button type="button" class="icon-btn icon-btn-lg${fav ? ' is-on' : ''}" data-pd="fav" aria-pressed="${fav}" aria-label="Save to favourites" data-key="pd-fav">${fav ? ICONS.heartFilled : ICONS.heart}</button>
          <button type="button" class="btn btn-secondary btn-compact${listed ? ' is-on' : ''}" data-pd="shop" aria-pressed="${listed}" data-key="pd-shop">${ICONS.bag}<span>${listed ? 'On shopping list' : 'Add to shopping list'}</span></button>
        </div>
        <button type="button" class="btn btn-secondary btn-compact${owned ? ' is-on' : ''}" data-pd="own" aria-pressed="${owned}" data-key="pd-own">${ICONS.shelf}<span>${owned ? 'On my shelf' : 'I already own this'}</span></button>
        <a class="shop-link" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" aria-label="View in shop: ${esc(productName(p))} (opens in a new tab)">View in shop ${ICONS.external}</a>
      </div>

      ${similar.length ? `
      <h2 class="section-title">Similar products</h2>
      <ul class="prod-list">${similar.map((x) => productCard(x, ctx)).join('')}</ul>` : ''}

      <p class="disclaimer">SkinMatch gives cosmetic guidance, not medical advice. Patch-test new products. Prices may change.</p>
    </section>`;
}

export function mount(root, ctx, id) {
  const p = ctx.byId[id];
  if (!p) return;
  const { store } = ctx;
  const toggle = (list, message) => {
    const on = store[list].includes(p.id);
    store[list] = on ? store[list].filter((x) => x !== p.id) : [...store[list], p.id];
    ctx.save();
    ctx.rerender();
    toast(on ? message[1] : message[0]);
  };

  root.querySelector('[data-pd="quiz"]')?.addEventListener('click', () => ctx.startQuiz());
  root.querySelector('[data-pd="fav"]').addEventListener('click', () => toggle('favourites', ['Saved to favourites', 'Removed from favourites']));
  root.querySelector('[data-pd="shop"]').addEventListener('click', () => toggle('shopping', ['Added to your shopping list', 'Removed from your shopping list']));
  root.querySelector('[data-pd="own"]').addEventListener('click', () => {
    const owned = !store.shelf.includes(p.id);
    setOwned(ctx, p.id, owned);
    ctx.save();
    ctx.rerender();
    toast(owned ? 'Added to My shelf' : 'Removed from My shelf');
  });
  root.querySelector('[data-pd="add"]').addEventListener('click', () => openAddSheet(ctx, p));
}

function openAddSheet(ctx, p) {
  const routine = ctx.store.routine || { AM: [], PM: [] };
  const times = [usableAM(p) && 'AM', usablePM(p) && 'PM'].filter(Boolean);
  const profile = ctx.profile();
  const warn = exclusionReason(p, profile);

  const groups = times.map((time) => {
    const label = time === 'AM' ? 'Morning' : 'Evening';
    const already = routine[time].some((s) => s.productId === p.id);
    const steps = routine[time]
      .map((s, i) => ({ s, i, cur: ctx.byId[s.productId] }))
      .filter(({ cur }) => cur && (cur.category === p.category ||
        (TREATMENT_CATEGORIES.includes(cur.category) && TREATMENT_CATEGORIES.includes(p.category))));
    return `
      <h3 class="sheet-sub">${label}</h3>
      <ul class="option-list">
        ${steps.map(({ s, i, cur }) => `<li><button type="button" class="option" data-add="${time}" data-index="${i}" ${cur.id === p.id ? 'disabled' : ''}>
          <span>Replace ${esc(s.step.toLowerCase())}<small>${cur.id === p.id ? 'Already in this step' : `Now: ${esc(productName(cur))}`}</small></span>${ICONS.swap}</button></li>`).join('')}
        <li><button type="button" class="option" data-add="${time}" data-index="" ${already ? 'disabled' : ''}>
          <span>Add as a new ${label.toLowerCase()} step${already ? `<small>Already in your ${label.toLowerCase()} routine</small>` : ''}</span>${ICONS.plus}</button></li>
      </ul>`;
  }).join('');

  openSheet({
    title: 'Add to routine',
    body: `
      <p class="sheet-text"><strong>${esc(productName(p))}</strong></p>
      ${warn ? `<p class="alt-note">${ICONS.info}<span>${esc(warn)}</span></p>` : ''}
      ${(p.acid || p.retinoid) && times.includes('AM') ? `<p class="alt-note">${ICONS.info}<span>SkinMatch keeps strong actives to the evening – we suggest an evening step.</span></p>` : ''}
      ${groups}`,
    onMount(sheet) {
      sheet.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => {
        const index = b.dataset.index === '' ? null : Number(b.dataset.index);
        addToRoutine(ctx, p, b.dataset.add, index);
        closeSheet();
        ctx.rerender();
        toast(`Added to your ${b.dataset.add === 'AM' ? 'morning' : 'evening'} routine`);
      }));
    },
  });
}
