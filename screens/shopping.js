/* Shopping list with total and links to each shop. */

import { esc, ICONS, thumb, backHeader, emptyState, formatPrice, productName, toast, plural } from '../ui.js';

export const title = () => 'Shopping list';
export const backFallback = () => '#profile';

export function render(ctx) {
  const list = ctx.store.shopping.map((id) => ctx.byId[id]).filter(Boolean);
  const total = list.reduce((s, p) => s + p.price, 0);
  return `
    <section class="screen screen-page">
      ${backHeader('Shopping list')}
      <h1 class="page-title" tabindex="-1" data-focus>Shopping list</h1>
      ${list.length ? `
        <p class="page-sub">${plural(list.length, 'product')} · prices may change</p>
        <ul class="steps">
          ${list.map((p) => `
            <li class="step-card">
              <div class="routine-prod">
                ${thumb(p)}
                <div class="own-text">
                  <a class="step-name step-link" href="#product-${esc(p.id)}">${esc(p.name)}</a>
                  <p class="step-brand">${esc(p.brand)} · ${esc(p.size)}</p>
                </div>
                <span class="step-price">${formatPrice(p.price)}</span>
              </div>
              <div class="step-actions">
                <a class="shop-link" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" aria-label="View in shop: ${esc(productName(p))} (opens in a new tab)">View in shop ${ICONS.external}</a>
                <button type="button" class="icon-btn icon-btn-sm" data-remove="${esc(p.id)}" aria-label="Remove ${esc(p.name)} from the list">${ICONS.trash}</button>
              </div>
            </li>`).join('')}
        </ul>
        <div class="total-row"><span>Total</span><span class="total-amount">${formatPrice(total)}</span></div>
      ` : emptyState({ text: 'Your shopping list is empty. Add products from their product page.', action: 'Explore products', href: '#explore' })}
    </section>`;
}

export function mount(root, ctx) {
  root.querySelectorAll('[data-remove]').forEach((b) => b.addEventListener('click', () => {
    ctx.store.shopping = ctx.store.shopping.filter((id) => id !== b.dataset.remove);
    ctx.save();
    ctx.rerender();
    toast('Removed from your shopping list');
    root.querySelector('[data-focus]')?.focus();
  }));
}
