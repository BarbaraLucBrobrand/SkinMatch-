/* Ingredient glossary. */

import { esc, ICONS, backHeader, emptyState, formatPrice } from '../ui.js';
import { GLOSSARY, productsWith } from '../content.js';
import { CONCERN_LABELS } from '../matching.js';

export const title = () => 'Ingredient glossary';
export const backFallback = () => '#profile';

let query = '';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function entryHtml(g, ctx, open) {
  const products = productsWith(g, ctx.products);
  return `
    <li>
      <details class="gl-entry" id="gl-${esc(g.id)}"${open ? ' open' : ''}>
        <summary><span>${esc(g.name)}</span><span class="gl-count">${products.length}</span>${ICONS.chevronDown}</summary>
        <div class="gl-body">
          <p>${esc(g.what)}</p>
          <dl class="gl-facts">
            <div><dt>Good for</dt><dd>${g.goodFor.map((c) => esc(cap(CONCERN_LABELS[c] || c))).join(', ')}</dd></div>
            <div><dt>How often</dt><dd>${esc(g.often)}</dd></div>
            <div><dt>Don't combine with</dt><dd>${esc(g.avoid)}</dd></div>
            ${g.pregnancy ? `<div><dt>Pregnancy</dt><dd>${esc(g.pregnancy)}</dd></div>` : ''}
          </dl>
          <p class="gl-sub">In our catalogue</p>
          <ul class="gl-products">
            ${products.map((p) => `<li><a href="#product-${esc(p.id)}">${esc(p.brand)} ${esc(p.name)}</a><span>${formatPrice(p.price)}</span></li>`).join('')}
          </ul>
        </div>
      </details>
    </li>`;
}

function listHtml(ctx, openId) {
  const needle = query.trim().toLowerCase();
  const list = GLOSSARY
    .filter((g) => productsWith(g, ctx.products).length)
    .filter((g) => !needle || `${g.name} ${g.what}`.toLowerCase().includes(needle))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (!list.length) return emptyState({ text: 'No ingredient matches your search.', action: 'Clear search', actionAttr: 'data-gl-clear' });
  return `<ul class="gl-list">${list.map((g) => entryHtml(g, ctx, g.id === openId)).join('')}</ul>`;
}

export function render(ctx, openId) {
  return `
    <section class="screen screen-page">
      ${backHeader('Glossary')}
      <h1 class="page-title" tabindex="-1" data-focus>Ingredient glossary</h1>
      <p class="page-sub">What the key ingredients in our ${ctx.products.length} products do – in plain words.</p>
      <label class="visually-hidden" for="gl-search">Search ingredients</label>
      <div class="search-box">${ICONS.explore}<input id="gl-search" class="field field-search" type="search" value="${esc(query)}" placeholder="Search ingredients" autocomplete="off"></div>
      <div id="gl-results">${listHtml(ctx, openId)}</div>
      <p class="disclaimer">General cosmetic information, not medical advice. Check new products with your doctor if you are pregnant or breastfeeding.</p>
    </section>`;
}

export function mount(root, ctx, openId) {
  const results = root.querySelector('#gl-results');
  const wire = () => results.querySelector('[data-gl-clear]')?.addEventListener('click', () => {
    query = '';
    root.querySelector('#gl-search').value = '';
    results.innerHTML = listHtml(ctx, openId);
    wire();
  });
  wire();
  root.querySelector('#gl-search').addEventListener('input', (e) => {
    query = e.target.value;
    results.innerHTML = listHtml(ctx, openId);
    wire();
  });
  if (openId) {
    const el = root.querySelector(`#gl-${CSS.escape(openId)}`);
    if (el) requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
  }
}
