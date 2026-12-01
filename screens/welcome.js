/* Welcome – headline, quick facts and the way into onboarding or the quiz. */

import { logo } from '../ui.js';

export const title = () => 'Welcome';

export function render(ctx) {
  return `
    <section class="screen screen-start" aria-labelledby="start-title">
      <div class="start-deco" aria-hidden="true">
        <span class="circle circle-big"></span>
        <span class="circle circle-small"></span>
      </div>
      ${logo()}
      <div class="start-content">
        <h1 class="start-title" id="start-title" tabindex="-1" data-focus>Skincare that matches your skin</h1>
        <p class="start-text">Answer 12 quick questions about how your skin behaves. No guessing your skin type – we work it out and build a routine that fits your budget.</p>
        <ul class="pills" aria-label="At a glance">
          <li class="pill">3 minutes</li>
          <li class="pill">${ctx.products.length || 50} products</li>
          <li class="pill">Prices in PLN</li>
        </ul>
        <button type="button" class="btn btn-primary" data-go="start">Get started</button>
        <button type="button" class="btn-text" data-go="existing">I already have a profile</button>
        <p class="profile-note" id="profile-note" role="status" hidden></p>
        <p class="fineprint">Cosmetic guidance, not medical advice.</p>
      </div>
    </section>`;
}

export function mount(root, ctx) {
  root.querySelector('[data-go="start"]').addEventListener('click', () => {
    if (ctx.store.onboarded) ctx.startQuiz();
    else ctx.navigate('#onboarding');
  });
  root.querySelector('[data-go="existing"]').addEventListener('click', () => {
    const note = root.querySelector('#profile-note');
    note.hidden = false;
    if (ctx.store.profile) {
      note.textContent = 'Profiles are saved on this device only. Opening yours…';
      setTimeout(() => ctx.navigate('#home'), 900);
    } else {
      note.textContent = "Profiles are saved on this device only, and we couldn't find one here. Tap Get started to take the quiz.";
    }
  });
}
