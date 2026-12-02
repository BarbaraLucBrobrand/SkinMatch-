/* Home – today's checklist, streak, SPF reminder, tip of the day, Ask SkinMatch, active-night planner. */

import {
  esc, ICONS, thumb, emptyState, dateKey, parseKey, dayName, announce, WEEK,
} from '../ui.js';
import {
  stepsFor, dayLog, toggleStep, streak, dayLevel, activePlans, restNights, lastDays, routineDate, autoTime,
} from '../model.js';
import { tipOfTheDay } from '../content.js';

export const tabs = true;
export const title = () => 'Home';

const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number);
  return h * 60 + m;
};

/** Text of the reminder banner for right now, or '' (also used by the app's minute timer). */
export function reminderBanner(ctx, now = new Date()) {
  const { store } = ctx;
  if (!store.routine) return '';
  const minutes = now.getHours() * 60 + now.getMinutes();
  const log = dayLog(store, dateKey(routineDate(now)));
  const am = toMinutes(store.settings.amReminder);
  const pm = toMinutes(store.settings.pmReminder);
  const early = minutes < 4 * 60; // 00:00–04:00 still belongs to the evening before
  // The morning window runs from the morning reminder until the evening reminder.
  if (!early && minutes >= am && minutes < pm && !log.amDone && store.routine.AM.length) {
    return 'Time for your morning routine';
  }
  if ((minutes >= pm || early) && !log.pmDone && store.routine.PM.length) {
    return 'Time for your evening routine';
  }
  return '';
}

function greeting(name, now) {
  const h = now.getHours();
  const part = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  return name ? `${part}, ${name}` : part;
}

export function render(ctx) {
  const now = new Date();
  const day = routineDate(now);
  const { store, byId } = ctx;
  const head = `
    <header class="home-head">
      <h1 class="page-title" tabindex="-1" data-focus>${esc(greeting(store.user.name, now))}</h1>
      <p class="page-sub">${day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
    </header>`;

  if (!ctx.hasRoutine()) {
    return `
      <section class="screen screen-tab">
        ${head}
        ${emptyState({ text: 'Take the 3-minute quiz and your daily routine will appear here.', action: 'Take the quiz', actionAttr: 'data-home="quiz"' })}
      </section>`;
  }

  const time = ctx.session.homeTab || autoTime(now);
  const key = dateKey(day);
  const log = dayLog(store, key);
  const steps = stepsFor(store.routine, time, day, byId);
  const ticked = new Set(log[time]);
  const done = time === 'AM' ? log.amDone : log.pmDone;
  const label = time === 'AM' ? 'Morning' : 'Evening';

  const banner = reminderBanner(ctx, now);
  const rows = steps.map((s, i) => {
    if (s.rest) {
      return `
        <li class="check-row is-rest">
          ${thumb(s.product)}
          <span class="check-text"><span class="check-step">${i + 1} · ${esc(s.step)}</span>
          <span class="check-name">${esc(s.product.brand)} ${esc(s.product.name)}</span>
          <span class="check-rest">${s.product.acid || s.product.retinoid
            ? `Rest ${time === 'AM' ? 'morning' : 'night'} – skip it today`
            : `Not today – next on ${esc(s.days.join(', '))}`}</span></span>
        </li>`;
    }
    const on = ticked.has(s.productId);
    const k = `${time}-${s.productId}`;
    return `
      <li>
        <button type="button" class="check-row${on ? ' is-done' : ''}${ctx.session.justTicked === k && on ? ' pop' : ''}"
          role="checkbox" aria-checked="${on}" data-tick="${esc(s.productId)}" data-time="${time}" data-date="${key}" data-key="tick-${esc(k)}">
          ${thumb(s.product)}
          <span class="check-text"><span class="check-step">${i + 1} · ${esc(s.step)}</span>
          <span class="check-name">${esc(s.product.brand)} ${esc(s.product.name)}</span></span>
          <span class="check-box" aria-hidden="true">${on ? ICONS.check : ''}</span>
        </button>
      </li>`;
  }).join('');
  ctx.session.justTicked = null;

  const sunscreen = steps.find((s) => s.product.category === 'Sunscreen');
  const spfCard = time === 'AM' && sunscreen && !ticked.has(sunscreen.productId) ? `
    <div class="card card-spf">
      <span class="card-icon">${ICONS.sun}</span>
      <div><p class="card-title">Don't skip SPF today</p>
      <p class="card-text">${esc(sunscreen.product.brand)} ${esc(sunscreen.product.name)} is the last step of your morning.</p></div>
    </div>` : '';

  // Streak: last 7 days, filled = both routines, half = one.
  const days = lastDays(7, day);
  const n = streak(store, day);
  const dots = days.map((d) => {
    const level = dayLevel(store, dateKey(d));
    const state = level === 2 ? 'both routines done' : level === 1 ? 'one routine done' : 'no routine done';
    return `<li class="streak-day"><span class="streak-dot level-${level}" aria-hidden="true"></span>
      <span class="streak-label" aria-hidden="true">${dayName(d).charAt(0)}</span>
      <span class="visually-hidden">${dayName(d)}: ${state}</span></li>`;
  }).join('');

  const plans = activePlans(store.routine, byId);
  const today = dayName(day);
  const planner = plans.length ? `
    <div class="card">
      <h2 class="card-heading">Active nights this week</h2>
      <p class="card-text">Strong actives work best a few times a week. The other days are rest days.</p>
      <ul class="week-row" aria-label="This week">
        ${WEEK.map((d) => {
          const plan = plans.find((p) => p.days.includes(d));
          return `<li class="week-day${plan ? ' is-active' : ''}${d === today ? ' is-today' : ''}">
            <span class="week-name">${d}</span>
            <span class="week-what">${plan ? 'Active' : 'Rest'}</span>
          </li>`;
        }).join('')}
      </ul>
      ${plans.map((p) => `<p class="card-text"><strong>${esc(p.product.name)}</strong>: ${p.days.join(', ')}.</p>`).join('')}
      ${restNights(plans).length ? `<p class="card-text">Rest nights: ${restNights(plans).join(', ')}.</p>` : ''}
    </div>` : '';

  return `
    <section class="screen screen-tab">
      ${head}
      ${banner ? `<div class="banner" role="status">${ICONS.bell}<p>${esc(banner)}</p></div>` : ''}

      <div class="card card-today">
        <div class="today-head">
          <h2 class="card-heading">Today</h2>
          <div class="segmented" role="group" aria-label="Routine">
            <button type="button" class="seg${time === 'AM' ? ' is-on' : ''}" data-home-tab="AM" aria-pressed="${time === 'AM'}" data-key="seg-AM">Morning</button>
            <button type="button" class="seg${time === 'PM' ? ' is-on' : ''}" data-home-tab="PM" aria-pressed="${time === 'PM'}" data-key="seg-PM">Evening</button>
          </div>
        </div>
        ${steps.length ? `<ul class="checklist">${rows}</ul>` : `<p class="card-text">No ${label.toLowerCase()} steps yet. Add some on the Routine tab.</p>`}
        ${done ? `<p class="done-note">${ICONS.checkDark}<span>${label} routine done</span></p>` : ''}
      </div>

      ${spfCard}

      <div class="card">
        <div class="streak-head">
          <h2 class="card-heading">${n}-day streak</h2>
          <a class="link-small" href="#progress">Calendar</a>
        </div>
        <ul class="streak-row" aria-label="Last 7 days">${dots}</ul>
      </div>

      <div class="card card-tip">
        <span class="card-icon">${ICONS.sparkle}</span>
        <div><p class="card-label">Tip of the day</p>
        <p class="card-text">${esc(tipOfTheDay(ctx.profile()))}</p></div>
      </div>

      <a class="card card-ask" href="#chat">
        <span class="card-icon">${ICONS.chat}</span>
        <span><span class="card-title">Ask SkinMatch</span>
        <span class="card-text">Questions about your routine? Ask how to use a product, how often or what clashes.</span></span>
        ${ICONS.chevronRight}
      </a>

      ${planner}

      <div class="tiles">
        <button type="button" class="tile" data-home="checkin">${ICONS.calendar}<span>Daily check-in</span></button>
        <a class="tile" href="#explore">${ICONS.explore}<span>Explore products</span></a>
        <button type="button" class="tile" data-home="quiz">${ICONS.swap}<span>Retake quiz</span></button>
      </div>
    </section>`;
}

export function mount(root, ctx) {
  root.querySelectorAll('[data-home="quiz"]').forEach((b) => b.addEventListener('click', () => ctx.startQuiz()));
  root.querySelector('[data-home="checkin"]')?.addEventListener('click', () => {
    ctx.session.openCheckin = true;
    ctx.navigate('#progress');
  });
  root.querySelectorAll('[data-home-tab]').forEach((b) => b.addEventListener('click', () => {
    ctx.session.homeTab = b.dataset.homeTab;
    ctx.rerender();
  }));
  // Use the routine and day that are on screen, even if the clock has moved on since.
  root.querySelectorAll('[data-tick]').forEach((b) => b.addEventListener('click', () => {
    const { time, date } = b.dataset;
    const day = parseKey(date);
    const id = b.dataset.tick;
    const before = dayLog(ctx.store, date);
    const wasDone = time === 'AM' ? before.amDone : before.pmDone;
    const done = toggleStep(ctx.store, ctx.byId, time, id, day);
    ctx.save();
    ctx.session.homeTab = time;
    ctx.session.justTicked = `${time}-${id}`;
    ctx.rerender();
    if (done && !wasDone) announce(`${time === 'AM' ? 'Morning' : 'Evening'} routine done. Streak: ${streak(ctx.store, day)} days.`);
  }));
}
