/* About SkinMatch. */

import { backHeader, logo } from '../ui.js';
import { brandCount } from '../data.js';

export const title = () => 'About';
export const backFallback = () => '#profile';

const TEAM = ['Barbara Łuć', 'Maja Kowalska', 'Barbara Kwiatkowska', 'Hanna Orzechowska'];

export function render(ctx) {
  return `
    <section class="screen screen-page">
      ${backHeader('About')}
      <div class="about-logo">${logo()}</div>
      <h1 class="page-title" tabindex="-1" data-focus>About SkinMatch</h1>
      <p class="pd-text">SkinMatch is a budget-first skincare guide for beginners in Poland. It works out your skin type from how your skin behaves, builds a morning and evening routine from ${ctx.products.length} products by ${brandCount(ctx.products)} brands (Korean skincare and The Ordinary) with prices in PLN, and helps you stick to it.</p>

      <h2 class="section-title">How matching works</h2>
      <p class="pd-text">Your answers about shine, pores, flaky patches, reactions and breakouts give an oil score and flags for sensitivity and breakouts – that sets your skin type. Products are first filtered by skin type, time of day and safety rules, such as no retinoids or exfoliating acids during pregnancy and at most one strong active, used in the evening. Each remaining product gets points for the concerns you ranked, and the best match per step wins, with ties going to the cheaper product. If the total is over your budget, the most expensive products are swapped for cheaper matches.</p>

      <h2 class="section-title">The team</h2>
      <ul class="team">${TEAM.map((n) => `<li>${n}</li>`).join('')}</ul>
      <p class="pd-text">A student startup project for a university AI course.</p>

      <h2 class="section-title">Good to know</h2>
      <p class="pd-text">Products, ingredients and prices come only from our product sheet. We don't use ratings, reviews, tracking or accounts, and everything you enter stays on this device.</p>

      <p class="disclaimer">SkinMatch gives cosmetic guidance, not medical advice. Patch-test new products. Prices may change. If you have painful, deep breakouts or a skin condition, see a dermatologist.</p>
    </section>`;
}
