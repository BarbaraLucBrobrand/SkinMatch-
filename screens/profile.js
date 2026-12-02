/* Profile – skin profile card, preferences, favourites, shelf, shopping list, Ask SkinMatch, SkinMatch card, links. */

import {
  esc, ICONS, thumb, emptyState, formatPrice, formatDate, openSheet, closeSheet, toast, plural, dateKey,
} from '../ui.js';
import {
  CONCERN_LABELS, skinTypeTitle, buildRoutine, exclusionReason,
} from '../matching.js';
import { QUESTION_BY_ID, computeProfile } from '../quiz.js';
import { toSavedRoutine, changedCount, activePlans, routineCost } from '../model.js';
import { sendRoutineSaved } from '../webhook.js';
import { openShareCard, cardFromStore } from '../share.js';

export const tabs = true;
export const title = () => 'Profile';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function productRows(ids, ctx, kind) {
  const list = ids.map((id) => ctx.byId[id]).filter(Boolean);
  if (!list.length) {
    const text = {
      favourites: 'Tap the heart on a product to save it here.',
      shelf: 'Products you already own show up here.',
    }[kind];
    return emptyState({ text, action: 'Explore products', href: '#explore' });
  }
  return `<ul class="mini-list">${list.map((p) => `
    <li>
      <a class="mini-row" href="#product-${esc(p.id)}">
        ${thumb(p)}
        <span class="mini-text"><span class="prod-brand">${esc(p.brand)}</span><span class="prod-name">${esc(p.name)}</span></span>
        <span class="mini-price">${formatPrice(p.price)}</span>
      </a>
    </li>`).join('')}</ul>`;
}

export function render(ctx) {
  const { store } = ctx;
  const profile = ctx.profile();
  const name = store.user.name;

  const card = profile ? `
    <div class="profile-card">
      <p class="profile-label">${name ? esc(name) : 'Your skin profile'}</p>
      <p class="profile-type">${esc(skinTypeTitle(profile))}</p>
      <ul class="chips" aria-label="Your profile">
        ${profile.concerns.map((c) => `<li class="chip">${esc(cap(CONCERN_LABELS[c]))}</li>`).join('')}
        <li class="chip">${esc(profile.budgetChip)}</li>
        <li class="chip">${profile.routineLength === 'full' ? 'Full routine' : 'Minimum routine'}</li>
      </ul>
      <p class="profile-summary">Sensitivity: ${profile.sensitive ? 'reacts easily' : 'not sensitive'}. Last quiz: ${store.profile.quizDate ? formatDate(store.profile.quizDate, { day: 'numeric', month: 'long', year: 'numeric' }) : '–'}.</p>
    </div>
    <div class="actions">
      <button type="button" class="btn btn-primary" data-pf="quiz">Retake quiz</button>
      <button type="button" class="btn btn-secondary" data-pf="prefs">Edit preferences</button>
    </div>` : `
    ${emptyState({ text: 'No skin profile yet. The quiz works out your skin type in 3 minutes.', action: 'Take the quiz', actionAttr: 'data-pf="quiz"' })}`;

  const shoppingTotal = store.shopping.reduce((s, id) => s + (ctx.byId[id]?.price || 0), 0);

  return `
    <section class="screen screen-tab">
      <header class="home-head">
        <h1 class="page-title" tabindex="-1" data-focus>${name ? esc(name) : 'Profile'}</h1>
        <p class="page-sub">Saved on this device only.</p>
      </header>
      ${card}

      <h2 class="section-title">Favourites</h2>
      ${productRows(store.favourites, ctx, 'favourites')}

      <h2 class="section-title">My shelf</h2>
      ${productRows(store.shelf, ctx, 'shelf')}

      <h2 class="section-title">More</h2>
      <ul class="menu">
        ${ctx.hasRoutine() ? `<li><a class="menu-row" href="#chat">${ICONS.chat}<span>Ask SkinMatch<small>Questions about your routine</small></span>${ICONS.chevronRight}</a></li>
        <li><button type="button" class="menu-row" data-pf="card">${ICONS.sparkle}<span>My SkinMatch card<small>Save it or send it to friends</small></span>${ICONS.chevronRight}</button></li>` : ''}
        <li><a class="menu-row" href="#shopping">${ICONS.bag}<span>Shopping list<small>${store.shopping.length ? `${plural(store.shopping.length, 'product')} · ${formatPrice(shoppingTotal)}` : 'Empty'}</small></span>${ICONS.chevronRight}</a></li>
        <li><a class="menu-row" href="#glossary">${ICONS.book}<span>Ingredient glossary</span>${ICONS.chevronRight}</a></li>
        <li><a class="menu-row" href="#app-settings">${ICONS.settings}<span>Settings<small>Reminders, dark mode, your data</small></span>${ICONS.chevronRight}</a></li>
        <li><a class="menu-row" href="#about">${ICONS.info}<span>About SkinMatch</span>${ICONS.chevronRight}</a></li>
      </ul>
    </section>`;
}

export function mount(root, ctx) {
  root.querySelectorAll('[data-pf="quiz"]').forEach((b) => b.addEventListener('click', () => ctx.startQuiz()));
  root.querySelector('[data-pf="prefs"]')?.addEventListener('click', () => openPrefs(ctx));
  root.querySelector('[data-pf="card"]')?.addEventListener('click', () => {
    const card = cardFromStore(ctx);
    if (card) openShareCard(card);
  });
}

/* ---------- Edit preferences: budget, routine length, things to avoid ---------- */

function openPrefs(ctx) {
  const answers = JSON.parse(JSON.stringify(ctx.store.profile.answers));
  const q10 = QUESTION_BY_ID.q10;
  const q11 = QUESTION_BY_ID.q11;
  const q12 = QUESTION_BY_ID.q12;

  const radios = (q, name) => q.options.map((o, i) => `
    <label class="radio-row"><input type="radio" name="${name}" value="${i}"${answers[q.id] === i ? ' checked' : ''}><span>${esc(o.label)}</span></label>`).join('');

  openSheet({
    title: 'Edit preferences',
    body: `
      <form class="prefs" id="prefs-form">
        <fieldset><legend class="field-label">Monthly budget</legend>${radios(q10, 'budget')}</fieldset>
        <fieldset><legend class="field-label">Routine length</legend>${radios(q11, 'length')}</fieldset>
        <fieldset><legend class="field-label">Anything to avoid?</legend>
          ${q12.options.map((o, i) => `<label class="radio-row"><input type="checkbox" name="avoid" value="${i}"${answers.q12.includes(i) ? ' checked' : ''}><span>${esc(o.label)}</span></label>`).join('')}
        </fieldset>
        <p class="hint" id="prefs-error" role="alert"></p>
        <button type="submit" class="btn btn-primary">Save preferences</button>
      </form>`,
    onMount(sheet) {
      const form = sheet.querySelector('#prefs-form');
      // "Nothing" is exclusive, like in the quiz.
      form.querySelectorAll('[name="avoid"]').forEach((box) => box.addEventListener('change', () => {
        const nothing = q12.options.findIndex((o) => o.exclusive);
        if (box.checked && Number(box.value) === nothing) {
          form.querySelectorAll('[name="avoid"]').forEach((b) => { if (b !== box) b.checked = false; });
        } else if (box.checked) {
          form.querySelector(`[name="avoid"][value="${nothing}"]`).checked = false;
        }
      }));
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const avoid = [...form.querySelectorAll('[name="avoid"]:checked')].map((b) => Number(b.value));
        if (!avoid.length) {
          sheet.querySelector('#prefs-error').textContent = 'Choose at least one option, or "Nothing".';
          return;
        }
        answers.q10 = Number(form.querySelector('[name="budget"]:checked').value);
        answers.q11 = Number(form.querySelector('[name="length"]:checked').value);
        answers.q12 = avoid;
        applyPrefs(ctx, answers);
      });
    },
  });
}

function applyPrefs(ctx, answers) {
  const { store } = ctx;
  const profile = computeProfile(answers);
  Object.assign(store.profile, {
    answers,
    budget: profile.budgetLabel,
    routineLength: profile.routineLength,
    avoid: profile.avoid,
  });
  ctx.save();

  const built = buildRoutine(ctx.products, profile);
  const fresh = toSavedRoutine(built, store.shelf);
  const n = changedCount(store.routine, fresh);
  const unsafe = store.routine
    ? [...store.routine.AM, ...store.routine.PM].filter((s) => ctx.byId[s.productId] && exclusionReason(ctx.byId[s.productId], profile)).length
    : 0;

  if (!store.routine || n === 0) {
    closeSheet();
    ctx.rerender();
    toast('Preferences saved');
    return;
  }

  openSheet({
    title: 'Update your routine?',
    body: `
      <p class="sheet-text">With your new preferences, the matching suggests a routine that changes ${plural(n, 'product')} (${built.total.toFixed(2)} PLN).</p>
      ${unsafe ? `<p class="alt-note">${ICONS.alert}<span>${plural(unsafe, 'product')} in your current routine no longer fit your preferences.</span></p>` : ''}
      <div class="sheet-actions">
        <button type="button" class="btn btn-primary" data-update>Update routine</button>
        <button type="button" class="btn btn-secondary" data-keep>Keep my current routine</button>
      </div>`,
    onMount(sheet) {
      sheet.querySelector('[data-update]').addEventListener('click', () => {
        store.routine = fresh;
        const plan = activePlans(fresh, ctx.byId)[0];
        store.activePlan = plan ? { productId: plan.product.id, days: plan.days } : null;
        store.history.push({ date: dateKey(), action: 'new_routine', to: [...new Set([...fresh.AM, ...fresh.PM].map((s) => s.productId))].join(',') });
        ctx.refreshToday();
        ctx.save();
        sendRoutineSaved(profile.type, fresh, routineCost(fresh, ctx.byId, store.shelf));
        closeSheet();
        ctx.rerender();
        toast('Routine updated');
      });
      sheet.querySelector('[data-keep]').addEventListener('click', () => {
        closeSheet();
        ctx.rerender();
        toast('Preferences saved');
      });
    },
  });
}
