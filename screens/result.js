/* Result – skin profile, the matched routine, "Save my routine", the SkinMatch card, the chat and a comparison on retake. */

import { CONCERN_LABELS, skinTypeTitle } from '../matching.js';
import { toSavedRoutine, changedCount, routineCost, activePlans } from '../model.js';
import { sendQuizResult, sendRoutineSaved } from '../webhook.js';
import {
  esc, ICONS, logo, formatPrice, productName, plural, capitalise, dateKey, copyText, announce, disclaimerNote,
} from '../ui.js';
import { DISCLAIMER } from '../content.js';
import { aiExplain } from '../ai.js';
import { openShareCard } from '../share.js';

export const title = () => 'Your match';

const shopLink = (p) => `
  <a class="shop-link" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer"
    aria-label="View in shop: ${esc(productName(p))} (opens in a new tab)">View in shop ${ICONS.external}</a>`;

export function render(ctx) {
  const { profile, routine, summary, reasons, notes, saved } = ctx.session.result;

  const chips = [...profile.concerns.map((c) => capitalise(CONCERN_LABELS[c])), profile.budgetChip]
    .map((c) => `<li class="chip">${esc(c)}</li>`).join('');

  const amCards = routine.am.map((s, i) => `
    <li class="step-card">
      <div class="step-top">
        <span class="step-label">${i + 1} · ${esc(s.label)}</span>
        <span class="step-price">${formatPrice(s.product.price)}</span>
      </div>
      <p class="step-name">${esc(productName(s.product))}</p>
      <p class="step-reason">${esc(reasons[s.product.id])}</p>
      ${shopLink(s.product)}
    </li>`).join('');

  const pmRows = routine.pm.map((s, i) => `
    <li class="evening-row${s.sameAsAM ? ' is-same' : ''}">
      <div class="step-top">
        <span class="step-label">${i + 1} · ${esc(s.label)}</span>
        <span class="step-price${s.sameAsAM ? ' is-same' : ''}">${s.sameAsAM ? 'same as AM' : formatPrice(s.product.price)}</span>
      </div>
      <p class="step-name">${esc(productName(s.product))}</p>
      ${s.sameAsAM ? '' : `<p class="step-reason">${esc(reasons[s.product.id])}</p>${shopLink(s.product)}`}
    </li>`).join('');

  const extras = routine.extras.map((x) => `
    <li class="step-card">
      <div class="step-top">
        <span class="step-label">${esc(x.label)}</span>
        <span class="step-price">${formatPrice(x.product.price)}</span>
      </div>
      <p class="step-name">${esc(productName(x.product))}</p>
      <p class="step-reason">${esc(reasons[x.product.id])} ${esc(x.note)}</p>
      ${shopLink(x.product)}
    </li>`).join('');

  const warnings = notes.warnings.map((w) => `
    <div class="warning" role="note">${ICONS.alert}<p>${esc(w)}</p></div>`).join('');

  const budgetText = notes.overBudget
    ? `<p class="budget-note is-over">${esc(notes.overBudget)}</p>`
    : Number.isFinite(profile.budgetMax)
      ? `<p class="budget-note">Fits your budget of ${profile.budgetMax} PLN. Products used morning and evening are counted once.</p>`
      : '<p class="budget-note">Products used morning and evening are counted once.</p>';

  // Retake with a saved routine: show what would change before replacing it.
  let compare = '';
  const current = ctx.store.routine;
  if (current && !saved) {
    const n = changedCount(current, toSavedRoutine(routine));
    compare = `
      <div class="compare-box" role="note">
        ${ICONS.swap}
        <p>${n ? `Your new routine changes ${plural(n, 'product')}.` : 'Your new routine has the same products as your current one.'}
        Saving replaces your current routine.</p>
      </div>`;
  }

  return `
    <section class="screen screen-result" aria-labelledby="result-title">
      ${logo()}
      <h1 class="result-title" id="result-title" tabindex="-1" data-focus>Your match is ready</h1>

      <div class="profile-card">
        <p class="profile-label">Your skin profile</p>
        <p class="profile-type">${esc(skinTypeTitle(profile))}</p>
        <ul class="chips" aria-label="Your focus and budget">${chips}</ul>
        <p class="profile-summary">${esc(summary)}</p>
        ${ctx.session.result.ai === 'done' ? '<p class="ai-badge">Explained by SkinMatch AI</p>' : ''}
      </div>
      ${warnings}

      <div class="routine-head"><h2>Morning</h2><span>${plural(routine.am.length, 'step')}</span></div>
      <ol class="steps">${amCards}</ol>

      <div class="routine-head"><h2>Evening</h2><span>${plural(routine.pm.length, 'step')}</span></div>
      <ol class="evening-card">${pmRows}</ol>

      <div class="total-row"><span>Total routine</span><span class="total-amount">${formatPrice(routine.total)}</span></div>
      ${budgetText}

      ${extras ? `
      <div class="extras-head">
        <h2>Optional extras</h2>
        <p>Not counted in the total.</p>
      </div>
      <ul class="steps">${extras}</ul>` : ''}

      <ul class="notes">
        ${notes.info.map((t) => `<li>${ICONS.info}<span>${esc(t)}</span></li>`).join('')}
      </ul>

      <a class="card card-ask" href="#chat">
        <span class="card-icon">${ICONS.chat}</span>
        <span><span class="card-title">Ask about your routine</span>
        <span class="card-text">How do I use it? How often? What clashes? Ask SkinMatch.</span></span>
        ${ICONS.chevronRight}
      </a>
      <button type="button" class="btn btn-share" data-result="card">${ICONS.sparkle}<span>See my SkinMatch card</span></button>

      ${compare}
      <button type="button" class="btn btn-primary btn-save" data-result="save" ${saved ? 'disabled' : ''}>${saved ? 'Routine saved' : current ? 'Replace my routine' : 'Save my routine'}</button>
      <div class="actions">
        <button type="button" class="btn btn-secondary" data-result="copy">Copy my routine</button>
        <button type="button" class="btn btn-secondary" data-result="retake">Retake quiz</button>
      </div>
      ${disclaimerNote({ after: 'Prices may change.' })}
    </section>`;
}

export function mount(root, ctx) {
  const result = ctx.session.result;
  if (!result.sent) {
    result.sent = true;
    sendQuizResult(result.profile, result.routine);
  }

  root.querySelector('[data-result="save"]').addEventListener('click', () => saveRoutine(ctx));
  root.querySelector('[data-result="card"]').addEventListener('click', () => openShareCard(result));
  root.querySelector('[data-result="retake"]').addEventListener('click', () => ctx.startQuiz());
  root.querySelector('[data-result="copy"]').addEventListener('click', async (e) => {
    const button = e.currentTarget;
    const ok = await copyText(routineAsText(result));
    button.textContent = ok ? 'Copied!' : 'Copy failed';
    announce(ok ? 'Routine copied to the clipboard.' : 'Copying failed. Please try again.');
    setTimeout(() => { button.textContent = 'Copy my routine'; }, 2000);
  });
  explainWithClaude(ctx);
}

/* Where Claude is available (artifact), it rewrites the "why" lines once; otherwise the rule text stays. */
async function explainWithClaude(ctx) {
  const result = ctx.session.result;
  if (result.ai) return;
  result.ai = 'loading';
  const got = await aiExplain(result.profile, result.routine);
  if (ctx.session.result !== result) return;
  if (got && Object.keys(got.reasons).length) {
    result.reasons = { ...result.reasons, ...got.reasons };
    if (got.summary) result.summary = got.summary;
    result.ai = 'done';
    if (location.hash === '#result') ctx.rerender();
  } else {
    result.ai = 'off';
  }
}

function saveRoutine(ctx) {
  const result = ctx.session.result;
  const { profile, answers } = result;
  const { store } = ctx;
  const today = dateKey();
  const hadRoutine = Boolean(store.routine);

  store.profile = {
    skinType: profile.type,
    oilScore: profile.oilScore,
    sensitive: profile.sensitive,
    acneProne: profile.acneProne,
    redFlag: profile.redFlag,
    concerns: profile.ranked,
    detected: profile.detected,
    ageRange: profile.ageRange,
    budget: profile.budgetLabel,
    routineLength: profile.routineLength,
    avoid: profile.avoid,
    quizDate: today,
    answers,
  };
  store.routine = toSavedRoutine(result.routine, store.shelf);
  const plan = activePlans(store.routine, ctx.byId)[0];
  store.activePlan = plan ? { productId: plan.product.id, days: plan.days } : null;
  store.user.createdAt = store.user.createdAt || today;
  store.onboarded = true;
  ctx.refreshToday();
  store.history.push({ date: today, action: hadRoutine ? 'new_routine' : 'routine_saved', to: [...new Set([...store.routine.AM, ...store.routine.PM].map((s) => s.productId))].join(',') });
  ctx.save();
  result.saved = true;
  ctx.session.quiz = null;

  sendRoutineSaved(profile.type, store.routine, routineCost(store.routine, ctx.byId, store.shelf));
  // End of the flow: show the shareable SkinMatch card, then go home when it closes.
  openShareCard(result, { onClose: () => ctx.returnHome() }).catch(() => ctx.returnHome());
}

function routineAsText({ profile, routine, reasons, notes }) {
  const lines = [];
  lines.push('My SkinMatch routine', '');
  lines.push(`Skin profile: ${skinTypeTitle(profile)}`);
  if (profile.concerns.length) lines.push(`Focus: ${profile.concerns.map((c) => CONCERN_LABELS[c]).join(', ')}`);
  lines.push(profile.budgetChip, '');

  lines.push('MORNING');
  routine.am.forEach((s, i) => {
    lines.push(`${i + 1}. ${s.label}: ${productName(s.product)} – ${formatPrice(s.product.price)}`);
    lines.push(`   ${reasons[s.product.id]}`);
    lines.push(`   ${s.product.url}`);
  });
  lines.push('', 'EVENING');
  routine.pm.forEach((s, i) => {
    if (s.sameAsAM) {
      lines.push(`${i + 1}. ${s.label}: ${productName(s.product)} – same as AM`);
    } else {
      lines.push(`${i + 1}. ${s.label}: ${productName(s.product)} – ${formatPrice(s.product.price)}`);
      lines.push(`   ${reasons[s.product.id]}`);
      lines.push(`   ${s.product.url}`);
    }
  });
  lines.push('', `Total routine: ${formatPrice(routine.total)}`);
  if (notes.overBudget) lines.push(notes.overBudget);

  if (routine.extras.length) {
    lines.push('', 'Optional extras (not in the total):');
    routine.extras.forEach((x) => {
      lines.push(`- ${x.label}: ${productName(x.product)} – ${formatPrice(x.product.price)}. ${x.note}`);
      lines.push(`  ${x.product.url}`);
    });
  }
  lines.push('', 'Notes:');
  [...notes.warnings, ...notes.info].forEach((n) => lines.push(`- ${n}`));
  lines.push('', `${DISCLAIMER.short} Prices may change.`);
  return lines.join('\n');
}
