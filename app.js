/* SkinMatch – router, shared state and app shell. */

import { loadProducts } from './data.js';
import { loadStore, saveStore } from './storage.js';
import { computeProfile, isAnswerComplete } from './quiz.js';
import { ICONS, logo, closeSheet, dateKey, openDisclaimer } from './ui.js';
import { stepsFor, routineDate, autoTime, refreshDay } from './model.js';

import * as start from './screens/start.js';
import * as welcome from './screens/welcome.js';
import * as onboarding from './screens/onboarding.js';
import * as quiz from './screens/quiz.js';
import * as result from './screens/result.js';
import * as home from './screens/home.js';
import * as routine from './screens/routine.js';
import * as explore from './screens/explore.js';
import * as product from './screens/product.js';
import * as glossary from './screens/glossary.js';
import * as progress from './screens/progress.js';
import * as profile from './screens/profile.js';
import * as shopping from './screens/shopping.js';
import * as settings from './screens/settings.js';
import * as about from './screens/about.js';
import * as chat from './screens/chat.js';

const SCREENS = { start, welcome, onboarding, quiz, result, home, routine, explore, product, glossary, progress, profile, shopping, 'app-settings': settings, about, chat };

const TABS = [
  { route: 'home', label: 'Home', icon: 'home' },
  { route: 'routine', label: 'Routine', icon: 'routine' },
  { route: 'explore', label: 'Explore', icon: 'explore' },
  { route: 'progress', label: 'Progress', icon: 'progress' },
  { route: 'profile', label: 'Profile', icon: 'profile' },
];

const app = document.getElementById('app');
const tabbar = document.getElementById('tabbar');

let profileCache = { key: null, value: null };
let pendingFocus = null;
let rewindTo = null;
const navStack = [];

function freshSession() {
  return {
    // The start screen shows once each time the app opens; afterStart is where it leads.
    started: false,
    afterStart: null,
    quiz: null,
    result: null,
    homeTab: null,
    routineTab: null,
    openCheckin: false,
    justTicked: null,
    chat: null,
    explore: {
      q: '', category: '', skinType: '', concern: '', maxPrice: 300,
      time: '', noRetinoids: false, noAcids: false, sort: 'match',
    },
  };
}

/* ---------- Shared context passed to every screen ---------- */

const ctx = {
  products: [],
  byId: {},
  store: loadStore(),
  route: { name: 'welcome', param: null },
  session: freshSession(),

  /** Clears everything kept in memory (used by Reset everything). */
  resetSession() {
    this.session = freshSession();
    navStack.length = 0;
  },

  /** After saving a routine: go back through history to Home (or the first entry, which redirects to Home). */
  returnHome() {
    const i = navStack.lastIndexOf('#home');
    const target = i >= 0 ? i : 0;
    const steps = navStack.length - 1 - target;
    if (steps > 0) {
      rewindTo = target;
      history.go(-steps);
    } else {
      this.navigate('#home', { replace: true });
    }
  },

  save() {
    saveStore(this.store);
  },

  /** Full matching profile (from the saved quiz answers), or null. */
  profile() {
    const answers = this.store.profile?.answers;
    if (!answers || !isAnswerComplete(answers)) return null;
    const key = JSON.stringify(answers);
    if (profileCache.key !== key) profileCache = { key, value: computeProfile(answers) };
    return profileCache.value;
  },

  hasRoutine() {
    return Boolean(this.store.routine && (this.store.routine.AM.length || this.store.routine.PM.length));
  },

  navigate(hash, { replace = false } = {}) {
    if (location.hash === hash) { render(true); return; }
    if (replace) {
      history.replaceState(null, '', hash);
      if (navStack.length) navStack[navStack.length - 1] = hash;
      render(true);
    } else {
      location.hash = hash;
    }
  },

  /** In-app back button: browser back when we came from inside the app, otherwise a fallback. */
  back(fallback) {
    if (navStack.length > 1) history.back();
    else this.navigate(fallback || defaultHash(), { replace: true });
  },

  rerender() {
    render(false);
  },

  /** Element id to focus after the next re-render (when the focused control disappears). */
  focusAfter(id) {
    pendingFocus = id;
  },

  /** Recomputes today's "routine done" flags after the routine changed. */
  refreshToday() {
    refreshDay(this.store, this.byId, routineDate());
  },

  /** Leaves the start screen: to the given hash, the link the app was opened with, or the default. */
  enterApp(target) {
    this.session.started = true;
    this.navigate(target || this.session.afterStart || defaultHash(), { replace: true });
  },

  startQuiz() {
    this.session.quiz = { index: 0, answers: {}, progressShown: 0, timer: null };
    this.session.result = null;
    this.navigate('#quiz');
  },

  applyTheme() {
    document.documentElement.dataset.theme = this.store.settings.darkMode ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = this.store.settings.darkMode ? '#2B1F1B' : '#F7F1E8';
  },
};

/* ---------- Router ---------- */

function defaultHash() {
  return ctx.store.profile ? '#home' : '#welcome';
}

function parseHash() {
  let raw;
  try { raw = decodeURIComponent(location.hash.slice(1)); } catch { return null; }
  const m = raw.match(/^(product|glossary)-(.+)$/);
  if (m) return { name: m[1], param: m[2] };
  if (Object.hasOwn(SCREENS, raw)) return { name: raw, param: null };
  return null;
}

function resolveRoute() {
  const route = parseHash();
  if (!route) return { redirect: defaultHash() };
  if (!ctx.session.started && route.name !== 'start') {
    ctx.session.afterStart = location.hash;
    return { redirect: '#start' };
  }
  if (route.name === 'result' && !ctx.session.result) return { redirect: defaultHash() };
  // Once a profile exists, the first-launch screens lead back to Home.
  if ((route.name === 'welcome' || route.name === 'onboarding') && ctx.store.profile) return { redirect: '#home' };
  if (route.name === 'quiz' && !ctx.session.quiz) {
    ctx.session.quiz = { index: 0, answers: {}, progressShown: 0, timer: null };
  }
  return route;
}

function onHashChange() {
  const hash = location.hash || defaultHash();
  if (rewindTo !== null) {
    navStack.length = rewindTo + 1;
    navStack[rewindTo] = hash;
    rewindTo = null;
  } else if (navStack.length > 1 && navStack[navStack.length - 2] === hash) navStack.pop();
  else navStack.push(hash);
  render(true);
}

function renderTabbar(active) {
  tabbar.innerHTML = TABS.map((t) => `
    <a class="tab${t.route === active ? ' is-active' : ''}" href="#${t.route}"${t.route === active ? ' aria-current="page"' : ''}>
      <span class="tab-icon">${ICONS[t.icon]}</span>
      <span class="tab-label">${t.label}</span>
      <span class="tab-dot" aria-hidden="true"></span>
    </a>`).join('');
}

function render(isNavigation) {
  closeSheet();
  const route = resolveRoute();
  if (route.redirect) {
    history.replaceState(null, '', route.redirect);
    if (navStack.length) navStack[navStack.length - 1] = route.redirect;
    else navStack.push(route.redirect);
    render(isNavigation);
    return;
  }
  const screen = SCREENS[route.name];
  ctx.route = route;
  // The check-in form only stays open while you are on Progress.
  if (route.name !== 'progress') ctx.session.openCheckin = false;

  const scrollY = window.scrollY;
  const active = document.activeElement;
  const focusKey = active && app.contains(active) ? (active.dataset.key || active.id) : null;

  app.innerHTML = screen.render(ctx, route.param);
  document.body.classList.toggle('has-tabs', Boolean(screen.tabs));
  tabbar.hidden = !screen.tabs;
  if (screen.tabs) renderTabbar(route.name);
  document.title = screen.title ? `${screen.title(ctx, route.param)} · SkinMatch` : 'SkinMatch';

  if (screen.mount) screen.mount(app, ctx, route.param);

  if (isNavigation) {
    window.scrollTo(0, 0);
    app.firstElementChild?.classList.add('screen-enter');
    const heading = app.querySelector('[data-focus]');
    if (heading) heading.focus({ preventScroll: true });
  } else {
    window.scrollTo(0, scrollY);
    const wanted = pendingFocus ? document.getElementById(pendingFocus) : null;
    const kept = focusKey ? app.querySelector(`[data-key="${CSS.escape(focusKey)}"]`) || document.getElementById(focusKey) : null;
    const target = wanted || (kept && !kept.disabled ? kept : null);
    if (target) target.focus({ preventScroll: true });
    // The focused control went away: keep keyboard users on the page heading.
    else if (focusKey) app.querySelector('[data-focus]')?.focus({ preventScroll: true });
  }
  pendingFocus = null;
}

/* Global "back" buttons on full-screen pages. */
app.addEventListener('click', (event) => {
  const back = event.target.closest('[data-action="back"]');
  if (!back) return;
  const screen = SCREENS[ctx.route.name];
  ctx.back(screen.backFallback ? screen.backFallback(ctx) : defaultHash());
});

/* ---------- Reminders ---------- */

let lastNotified = '';
let lastBanner = '';

function reminderCheck() {
  const { settings: s } = ctx.store;
  if (!ctx.store.routine) return;
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const today = dateKey(routineDate(now));
  const log = ctx.store.log[today] || {};

  // Refresh Home when the reminder banner, the day or the Morning/Evening default changes.
  if (ctx.route.name === 'home' && !document.querySelector('.sheet-root.is-open')) {
    const state = `${home.reminderBanner(ctx, now)}|${dateKey(routineDate(now))}|${autoTime(now)}`;
    if (lastBanner && state !== lastBanner) {
      if (lastBanner.split('|')[1] !== state.split('|')[1]) ctx.session.homeTab = null;
      lastBanner = state;
      render(false);
    }
    lastBanner = state;
  }

  if (!s.notifications || !('Notification' in window) || Notification.permission !== 'granted') return;
  const due = [
    { time: 'AM', at: s.amReminder, done: log.amDone, text: 'Time for your morning routine' },
    { time: 'PM', at: s.pmReminder, done: log.pmDone, text: 'Time for your evening routine' },
  ].find((r) => r.at === hhmm && !r.done && stepsFor(ctx.store.routine, r.time, now, ctx.byId).length);
  if (!due || lastNotified === `${today}-${due.time}`) return;
  lastNotified = `${today}-${due.time}`;
  const options = { body: 'Open SkinMatch to tick off your steps.', icon: 'icons/icon-192.png', tag: `skinmatch-${due.time}` };
  navigator.serviceWorker?.getRegistration()
    .then((reg) => (reg ? reg.showNotification(due.text, options) : new Notification(due.text, options)))
    .catch(() => { try { new Notification(due.text, options); } catch { /* notifications unavailable */ } });
}

/* ---------- Boot ---------- */

function renderLoading() {
  app.innerHTML = `
    <section class="screen screen-center" aria-busy="true">
      ${logo()}
      <p class="error-text" role="status">Loading products…</p>
    </section>`;
  tabbar.hidden = true;
}

function renderError(detail) {
  console.error('[SkinMatch] Could not load products:', detail);
  tabbar.hidden = true;
  document.body.classList.remove('has-tabs');
  app.innerHTML = `
    <section class="screen screen-center" aria-labelledby="error-title">
      ${logo()}
      <h1 class="error-title" id="error-title" tabindex="-1" data-focus>We couldn't load our product list</h1>
      <p class="error-text">Please check your connection and try again. If you're running SkinMatch on your computer, open it through a local server (for example <code>python3 -m http.server 8000</code>) instead of double-clicking the file.</p>
      <button type="button" class="btn btn-primary" id="retry">Try again</button>
    </section>`;
  app.querySelector('#retry').addEventListener('click', boot);
  app.querySelector('[data-focus]').focus();
}

let started = false;

/* Saved routines, lists and favourites can point at products that are no longer
   in the CSV (for example after the catalogue changed). Remove those entries. */
function dropUnknownProducts() {
  const known = (id) => Boolean(ctx.byId[id]);
  const s = ctx.store;
  let changed = false;
  const keep = (list, test) => {
    if (!Array.isArray(list)) return list;
    const next = list.filter(test);
    if (next.length !== list.length) changed = true;
    return next;
  };
  if (s.routine) ['AM', 'PM'].forEach((t) => { s.routine[t] = keep(s.routine[t], (x) => known(x.productId)); });
  s.favourites = keep(s.favourites, known);
  s.shelf = keep(s.shelf, known);
  s.shopping = keep(s.shopping, known);
  if (changed) ctx.save();
}

async function boot() {
  ctx.applyTheme();
  renderLoading();
  try {
    ctx.products = await loadProducts();
    ctx.byId = Object.fromEntries(ctx.products.map((p) => [p.id, p]));
    dropUnknownProducts();
  } catch (err) {
    renderError(err);
    return;
  }
  if (!started) {
    started = true;
    window.addEventListener('hashchange', onHashChange);
    setInterval(reminderCheck, 30000);
  }
  if (!location.hash || !parseHash()) history.replaceState(null, '', defaultHash());
  navStack.length = 0;
  navStack.push(location.hash);
  render(true);
}

// "Read the full disclaimer" appears on many screens; one handler opens the sheet for all of them.
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-disclaimer]')) openDisclaimer();
});

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js').catch((err) =>
      console.warn('[SkinMatch] Service worker not registered:', err));
  });
}

boot();
