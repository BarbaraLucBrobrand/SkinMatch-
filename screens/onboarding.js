/* Onboarding – three swipeable cards with dots and Skip. */

import { esc, ICONS } from '../ui.js';
import { brandCount } from '../data.js';

export const title = () => 'Getting started';
export const backFallback = () => '#welcome';

const CARDS = [
  {
    title: 'No guessing',
    text: 'You never pick your skin type. We work it out from how your skin behaves during the day.',
    art: 'art-a',
  },
  {
    title: 'Real products, your budget',
    text: (ctx) => `${ctx.products.length} products from ${brandCount(ctx.products)} brands – Korean skincare and The Ordinary – with prices in PLN. We match them to your skin and your monthly budget.`,
    art: 'art-b',
  },
  {
    title: 'Build the habit',
    text: 'Tick off your routine, track how your skin feels and see what works for you.',
    art: 'art-c',
  },
];

export function render(ctx) {
  const slides = CARDS.map((c, i) => `
    <li class="onb-card" id="onb-${i}" aria-roledescription="slide" aria-label="${i + 1} of ${CARDS.length}">
      <div class="onb-art ${c.art}" aria-hidden="true"><span></span><span></span></div>
      <h2 class="onb-title">${esc(c.title)}</h2>
      <p class="onb-text">${esc(typeof c.text === 'function' ? c.text(ctx) : c.text)}</p>
      ${i === CARDS.length - 1 ? `
        <label class="field-label" for="onb-name">What should we call you? <span class="optional">(optional)</span></label>
        <input class="field" id="onb-name" type="text" autocomplete="given-name" maxlength="30" value="${esc(ctx.store.user.name)}" placeholder="First name">
      ` : ''}
    </li>`).join('');

  return `
    <section class="screen screen-onb" aria-labelledby="onb-heading">
      <div class="page-top">
        <button type="button" class="icon-btn" data-action="back" aria-label="Back to welcome">${ICONS.chevronLeft}</button>
        <h1 class="visually-hidden" id="onb-heading" tabindex="-1" data-focus>How SkinMatch works</h1>
        <button type="button" class="btn-text btn-skip" data-onb="skip">Skip</button>
      </div>
      <ul class="onb-track" aria-label="How SkinMatch works">${slides}</ul>
      <div class="onb-dots" role="group" aria-label="Choose a card">
        ${CARDS.map((c, i) => `<button type="button" class="onb-dot${i === 0 ? ' is-active' : ''}" data-dot="${i}" aria-label="Card ${i + 1}: ${esc(c.title)}"${i === 0 ? ' aria-current="true"' : ''}></button>`).join('')}
      </div>
      <div class="quiz-bottom">
        <button type="button" class="btn btn-primary" data-onb="next">Next</button>
      </div>
    </section>`;
}

export function mount(root, ctx) {
  const track = root.querySelector('.onb-track');
  const dots = [...root.querySelectorAll('.onb-dot')];
  const next = root.querySelector('[data-onb="next"]');
  let current = 0;

  const cards = [...root.querySelectorAll('.onb-card')];
  const setCurrent = (i) => {
    current = i;
    cards.forEach((c, j) => { c.inert = j !== i; });
    dots.forEach((d, j) => {
      d.classList.toggle('is-active', j === i);
      if (j === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });
    next.textContent = i === CARDS.length - 1 ? 'Start the quiz' : 'Next';
  };

  const goTo = (i) => {
    const card = root.querySelector(`#onb-${i}`);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({ left: card.offsetLeft - track.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
    setCurrent(i);
  };

  track.addEventListener('scroll', () => {
    const i = Math.round(track.scrollLeft / track.clientWidth);
    if (i !== current && i >= 0 && i < CARDS.length) setCurrent(i);
  }, { passive: true });

  dots.forEach((d) => d.addEventListener('click', () => goTo(Number(d.dataset.dot))));
  setCurrent(0);

  const finish = () => {
    const name = root.querySelector('#onb-name').value.trim();
    ctx.store.user.name = name;
    ctx.store.onboarded = true;
    ctx.save();
    ctx.startQuiz();
  };

  next.addEventListener('click', () => (current < CARDS.length - 1 ? goTo(current + 1) : finish()));
  root.querySelector('[data-onb="skip"]').addEventListener('click', finish);
}
