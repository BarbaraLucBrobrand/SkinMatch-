/* Routine – steps with swap, owned products, reorder/remove and the conflict checker. */

import {
  esc, ICONS, thumb, emptyState, formatPrice, productName, openSheet, closeSheet, confirmSheet, toast, dateKey, disclaimerNote,
} from '../ui.js';
import {
  alternativesFor, matchPercent, reasonFor, slotFor, isSafetyExcluded, exclusionReason, similarProducts, skinTypeTitle, stepLabel,
} from '../matching.js';
import { routineCost, slotMap, stepFrequency, howToUse, conflicts, activePlans } from '../model.js';
import { usableAM, usablePM } from '../data.js';

export const tabs = true;
export const title = () => 'Routine';

const stepName = (category) => (category === 'Sunscreen' ? 'SPF' : category);

export function render(ctx) {
  const { store, byId } = ctx;
  if (!ctx.hasRoutine()) {
    return `
      <section class="screen screen-tab">
        <header class="home-head"><h1 class="page-title" tabindex="-1" data-focus>Your routine</h1></header>
        ${emptyState({ text: 'No routine yet. The quiz builds one around your skin and budget.', action: 'Take the quiz', actionAttr: 'data-routine="quiz"' })}
      </section>`;
  }

  const profile = ctx.profile();
  const time = ctx.session.routineTab || 'AM';
  const steps = store.routine[time];
  const amIds = new Set(store.routine.AM.map((s) => s.productId));
  const warnings = conflicts(store.routine, byId);

  const cards = steps.map((s, i) => {
    const p = byId[s.productId];
    if (!p) return '';
    const owned = s.owned || store.shelf.includes(p.id);
    const same = time === 'PM' && amIds.has(p.id);
    const price = owned ? 'Owned' : same ? 'same as AM' : formatPrice(p.price);
    const unsafe = exclusionReason(p, profile);
    return `
      <li class="step-card routine-card">
        <div class="step-top">
          <span class="step-label">${i + 1} · ${esc(s.step)}</span>
          <span class="step-price${owned || same ? ' is-same' : ''}">${price}</span>
        </div>
        <div class="routine-prod">
          ${thumb(p)}
          <div>
            <a class="step-name step-link" href="#product-${esc(p.id)}">${esc(p.name)}</a>
            <p class="step-brand">${esc(p.brand)}</p>
          </div>
        </div>
        <dl class="routine-meta">
          <div><dt>How often</dt><dd>${esc(stepFrequency(p, time))}</dd></div>
          <div><dt>How to use</dt><dd>${esc(howToUse(p))}</dd></div>
        </dl>
        ${unsafe ? `<p class="alt-note">${ICONS.alert}<span>Not recommended for you: ${esc(unsafe)}</span></p>` : ''}
        <div class="step-actions">
          <button type="button" class="chip-btn" data-swap="${i}" data-key="swap-${time}-${i}">${ICONS.swap}<span>Swap</span></button>
          <button type="button" class="chip-btn${owned ? ' is-on' : ''}" data-own="${i}" aria-pressed="${owned}" data-key="own-${time}-${i}">${ICONS.shelf}<span>I own this</span></button>
          <span class="step-move">
            <button type="button" class="icon-btn icon-btn-sm" data-move="${i}" data-dir="-1" aria-label="Move ${esc(s.step)} up" data-key="up-${time}-${i}" ${i === 0 ? 'disabled' : ''}>${ICONS.up}</button>
            <button type="button" class="icon-btn icon-btn-sm" data-move="${i}" data-dir="1" aria-label="Move ${esc(s.step)} down" data-key="down-${time}-${i}" ${i === steps.length - 1 ? 'disabled' : ''}>${ICONS.down}</button>
            <button type="button" class="icon-btn icon-btn-sm" data-remove="${i}" aria-label="Remove ${esc(s.step)} from your routine" data-key="rm-${time}-${i}">${ICONS.trash}</button>
          </span>
        </div>
      </li>`;
  }).join('');

  const cost = routineCost(store.routine, byId, store.shelf);
  const budget = profile?.budgetMax ?? Infinity;
  const budgetLine = Number.isFinite(budget)
    ? (cost <= budget ? `Within your ${budget} PLN monthly budget.` : `${formatPrice(cost - budget)} over your ${budget} PLN budget.`)
    : 'No budget limit set.';

  return `
    <section class="screen screen-tab">
      <header class="home-head">
        <h1 class="page-title" tabindex="-1" data-focus>Your routine</h1>
        ${profile ? `<p class="page-sub">${esc(skinTypeTitle(profile))} · ${esc(profile.budgetChip)}</p>` : ''}
      </header>

      <div class="segmented segmented-wide" role="group" aria-label="Routine">
        <button type="button" class="seg${time === 'AM' ? ' is-on' : ''}" data-tab="AM" aria-pressed="${time === 'AM'}" data-key="rt-AM">${ICONS.sun}<span>Morning</span></button>
        <button type="button" class="seg${time === 'PM' ? ' is-on' : ''}" data-tab="PM" aria-pressed="${time === 'PM'}" data-key="rt-PM">${ICONS.moon}<span>Evening</span></button>
      </div>

      ${warnings.map((w) => `<div class="warning" role="note">${ICONS.alert}<p>${esc(w)}</p></div>`).join('')}

      ${steps.length ? `<ol class="steps">${cards}</ol>` : emptyState({ text: `Your ${time === 'AM' ? 'morning' : 'evening'} routine is empty.`, action: 'Add my own product', actionAttr: 'data-add-own' })}

      ${steps.length ? `<button type="button" class="btn btn-secondary btn-add" id="add-own" data-add-own>${ICONS.plus}<span>Add my own product</span></button>` : ''}

      <div class="total-row cost-row">
        <span>Routine cost per month<small>${esc(budgetLine)}</small></span>
        <span class="total-amount">${formatPrice(cost)}</span>
      </div>
      <p class="budget-note">Each product is counted once. Products you own are not added to the cost.</p>
      ${disclaimerNote()}
    </section>`;
}

export function mount(root, ctx) {
  const { store } = ctx;
  root.querySelector('[data-routine="quiz"]')?.addEventListener('click', () => ctx.startQuiz());
  if (!ctx.hasRoutine()) return;
  const time = ctx.session.routineTab || 'AM';
  const steps = store.routine[time];

  const commit = (message) => {
    const plan = activePlans(store.routine, ctx.byId)[0];
    store.activePlan = plan ? { productId: plan.product.id, days: plan.days } : null;
    ctx.refreshToday();
    ctx.save();
    ctx.rerender();
    if (message) toast(message);
  };

  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
    ctx.session.routineTab = b.dataset.tab;
    ctx.rerender();
  }));

  root.querySelectorAll('[data-move]').forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.move);
    const j = i + Number(b.dataset.dir);
    if (j < 0 || j >= steps.length) return;
    [steps[i], steps[j]] = [steps[j], steps[i]];
    // Keep focus on the same arrow, or on the other one when the step reaches the top or bottom.
    const up = Number(b.dataset.dir) < 0;
    const atEdge = up ? j === 0 : j === steps.length - 1;
    b.dataset.key = `${up !== atEdge ? 'up' : 'down'}-${time}-${j}`;
    commit('Step moved');
  }));

  root.querySelectorAll('[data-remove]').forEach((b) => b.addEventListener('click', async () => {
    const i = Number(b.dataset.remove);
    const p = ctx.byId[steps[i].productId];
    if (p?.category === 'Sunscreen') {
      const ok = await confirmSheet({
        title: 'Remove sunscreen?',
        text: 'Daily SPF keeps dark spots and redness from getting worse and protects your results. Remove it anyway?',
        confirm: 'Remove sunscreen',
        cancel: 'Keep it',
      });
      if (!ok) return;
    }
    const [removed] = steps.splice(i, 1);
    store.history.push({ date: dateKey(), action: 'remove', from: removed.productId });
    ctx.focusAfter(steps.length ? null : 'add-own');
    commit(`${removed.step} removed`);
  }));

  root.querySelectorAll('[data-own]').forEach((b) => b.addEventListener('click', () => {
    const id = steps[Number(b.dataset.own)].productId;
    const owned = !(steps[Number(b.dataset.own)].owned || store.shelf.includes(id));
    setOwned(ctx, id, owned);
    commit(owned ? 'Marked as owned – not counted in the cost' : 'No longer marked as owned');
  }));

  root.querySelectorAll('[data-swap]').forEach((b) => b.addEventListener('click', () =>
    openSwapSheet(ctx, time, Number(b.dataset.swap), commit)));

  root.querySelectorAll('[data-add-own]').forEach((b) => b.addEventListener('click', () =>
    openOwnSheet(ctx, time, null, commit)));
}

export function setOwned(ctx, productId, owned) {
  const { store } = ctx;
  store.shelf = store.shelf.filter((id) => id !== productId);
  if (owned) store.shelf.push(productId);
  if (store.routine) {
    [...store.routine.AM, ...store.routine.PM].forEach((s) => { if (s.productId === productId) s.owned = owned; });
  }
}

/* ---------- Swap sheet ---------- */

function openSwapSheet(ctx, time, index, commit) {
  const { store, byId, products } = ctx;
  const profile = ctx.profile();
  const step = store.routine[time][index];
  const current = byId[step.productId];
  const slot = step.slot || slotFor(current.category, time);
  const map = slotMap(store.routine, byId);

  // Never suggest something that is already in this routine.
  const inRoutine = new Set(store.routine[time].map((s) => s.productId));
  let options;
  if (slot && profile) {
    options = alternativesFor(slot, current.id, products, profile, map, 3, inRoutine);
  } else {
    options = similarProducts(current, products)
      .filter((p) => !inRoutine.has(p.id) && !isSafetyExcluded(p, profile))
      .slice(0, 3)
      .map((p) => ({ product: p, note: exclusionReason(p, profile) || '' }));
  }

  const rows = options.map((o, i) => {
    const p = o.product;
    const diff = p.price - current.price;
    const pct = matchPercent(p, profile, products);
    return `
      <li class="alt-row">
        <div class="alt-main">
          ${thumb(p)}
          <div>
            <p class="alt-name">${esc(productName(p))}</p>
            <p class="alt-meta">
              ${pct !== null ? `<span class="badge">${pct}% match</span>` : ''}
              <span class="${diff <= 0 ? 'diff-down' : 'diff-up'}">${diff === 0 ? 'Same price' : `${diff < 0 ? '−' : '+'}${formatPrice(Math.abs(diff))}`}</span>
            </p>
            <p class="alt-reason">${esc(profile ? reasonFor(p, profile) : p.mainFunction)}</p>
            ${o.note ? `<p class="alt-note">${ICONS.info}<span>${esc(o.note)}</span></p>` : ''}
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-compact" data-pick="${i}" aria-label="Choose ${esc(productName(p))}">Choose</button>
      </li>`;
  }).join('');

  openSheet({
    title: `Swap ${step.step.toLowerCase()}`,
    body: `
      <p class="sheet-text">Now: <strong>${esc(productName(current))}</strong> · ${formatPrice(current.price)}</p>
      ${options.length ? `<ul class="alt-list">${rows}</ul>` : '<p class="sheet-text">No other products in our catalogue fit this step for you.</p>'}
      <div class="sheet-divider"></div>
      <p class="sheet-text">Already own something for this step?</p>
      <button type="button" class="btn btn-secondary" data-own-pick>${ICONS.shelf}<span>Use a product I own</span></button>`,
    onMount(sheet) {
      sheet.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
        const p = options[Number(b.dataset.pick)].product;
        replaceStep(ctx, time, index, p, false);
        closeSheet();
        commit(`Swapped to ${p.name}`);
      }));
      sheet.querySelector('[data-own-pick]').addEventListener('click', () => openOwnSheet(ctx, time, index, commit));
    },
  });
}

function replaceStep(ctx, time, index, product, owned) {
  const { store } = ctx;
  const step = store.routine[time][index];
  store.history.push({ date: dateKey(), action: 'swap', from: step.productId, to: product.id });
  step.productId = product.id;
  step.step = step.slot ? stepLabel(step.slot, product) : stepName(product.category);
  if (owned) setOwned(ctx, product.id, true);
  step.owned = owned || store.shelf.includes(product.id);
}

/* ---------- "Add my own product" sheet ---------- */

function openOwnSheet(ctx, time, index, commit) {
  const { store, byId, products } = ctx;
  const profile = ctx.profile();
  const replacing = index !== null ? store.routine[time][index] : null;
  const categories = replacing
    ? [...new Set([byId[replacing.productId].category, ...(slotCategories(replacing, byId, time))])]
    : null;
  const usable = time === 'AM' ? usableAM : usablePM;
  const already = new Set(store.routine[time].map((s) => s.productId));
  const list = products.filter((p) => usable(p) && (!categories || categories.includes(p.category)));

  const rowsFor = (q) => {
    const needle = q.trim().toLowerCase();
    const shown = list.filter((p) => !needle || `${p.brand} ${p.name} ${p.category}`.toLowerCase().includes(needle));
    if (!shown.length) return '<li class="sheet-text">No products match your search.</li>';
    return shown.map((p) => {
      const blocked = isSafetyExcluded(p, profile);
      const added = already.has(p.id);
      return `
        <li class="own-row">
          ${thumb(p)}
          <div class="own-text">
            <p class="alt-name">${esc(productName(p))}</p>
            <p class="alt-reason">${esc(p.category)} · ${formatPrice(p.price)}</p>
            ${blocked ? `<p class="alt-note">${ICONS.alert}<span>${esc(exclusionReason(p, profile))}</span></p>` : ''}
            ${added ? `<p class="alt-reason">Already in this routine</p>` : ''}
          </div>
          <button type="button" class="btn btn-secondary btn-compact" data-own-add="${esc(p.id)}" ${blocked || added ? 'disabled' : ''}
            aria-label="Add ${esc(productName(p))}${blocked ? ' (not recommended for you)' : added ? ' (already in this routine)' : ''}">Add</button>
        </li>`;
    }).join('');
  };

  openSheet({
    title: replacing ? `Use my own ${replacing.step.toLowerCase()}` : `Add my own ${time === 'AM' ? 'morning' : 'evening'} product`,
    body: `
      <p class="sheet-text">Pick a product you already have. It joins your routine and isn't added to the cost.</p>
      <label class="visually-hidden" for="own-search">Search products</label>
      <div class="search-box">${ICONS.explore}<input id="own-search" class="field field-search" type="search" placeholder="Search brand or product" autocomplete="off"></div>
      <ul class="own-list">${rowsFor('')}</ul>`,
    onMount(sheet) {
      const listEl = sheet.querySelector('.own-list');
      const wire = () => listEl.querySelectorAll('[data-own-add]').forEach((b) => b.addEventListener('click', () => {
        const p = byId[b.dataset.ownAdd];
        if (replacing) {
          replaceStep(ctx, time, index, p, true);
        } else {
          const slot = slotFor(p.category, time);
          const taken = store.routine[time].some((s) => s.slot === slot);
          store.routine[time].push({ slot: taken ? null : slot, step: stepName(p.category), productId: p.id, owned: true });
          setOwned(ctx, p.id, true);
          store.history.push({ date: dateKey(), action: 'add', to: p.id });
        }
        closeSheet();
        commit(`${p.name} added as owned`);
      }));
      wire();
      sheet.querySelector('#own-search').addEventListener('input', (e) => {
        listEl.innerHTML = rowsFor(e.target.value);
        wire();
      });
    },
  });
}

function slotCategories(step, byId, time) {
  const slot = step.slot || slotFor(byId[step.productId].category, time);
  const map = { amCleanser: ['Cleanser'], pmCleanser: ['Cleanser'], amSerum: ['Serum'], pmTreatment: ['Serum', 'Toner', 'Toner pad', 'Exfoliant', 'Treatment'], amMoisturiser: ['Moisturiser'], pmMoisturiser: ['Moisturiser'], amSunscreen: ['Sunscreen'] };
  return map[slot] || [];
}

/* Used by the product page: add a product to a chosen step or as a new step. */
export function addToRoutine(ctx, product, time, index) {
  const { store } = ctx;
  if (!store.routine) store.routine = { AM: [], PM: [] };
  if (index !== null && index !== undefined && store.routine[time][index]) {
    replaceStep(ctx, time, index, product, false);
  } else if (!store.routine[time].some((s) => s.productId === product.id)) {
    const slot = slotFor(product.category, time);
    const taken = store.routine[time].some((s) => s.slot === slot);
    store.routine[time].push({
      slot: taken ? null : slot, step: stepName(product.category), productId: product.id, owned: store.shelf.includes(product.id),
    });
    store.history.push({ date: dateKey(), action: 'add', to: product.id });
  }
  const plan = activePlans(store.routine, ctx.byId)[0];
  store.activePlan = plan ? { productId: plan.product.id, days: plan.days } : null;
  ctx.refreshToday();
  ctx.save();
}

