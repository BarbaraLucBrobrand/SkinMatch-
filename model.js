/* Saved-routine helpers: cost, conflicts, active-night planner, daily log and streak. */

import { SLOTS } from './matching.js';
import { dateKey, addDays, dayName, WEEK } from './ui.js';

/** Converts a built routine (from buildRoutine) into the saved shape. */
export function toSavedRoutine(built, shelf = []) {
  const map = (steps) => steps.map((s) => ({
    slot: s.slot,
    step: s.label,
    productId: s.product.id,
    owned: shelf.includes(s.product.id),
  }));
  return { AM: map(built.am), PM: map(built.pm) };
}

export const routineIds = (routine) =>
  routine ? [...routine.AM, ...routine.PM].map((s) => s.productId) : [];

/** Monthly cost: each product once, skipping products the user already owns. */
export function routineCost(routine, byId, shelf = []) {
  if (!routine) return 0;
  const ids = new Set();
  [...routine.AM, ...routine.PM].forEach((s) => {
    if (!s.owned && !shelf.includes(s.productId)) ids.add(s.productId);
  });
  const total = [...ids].reduce((sum, id) => sum + (byId[id]?.price || 0), 0);
  return Math.round(total * 100) / 100;
}

/** { slotKey: product } for the saved routine, used by the matching rules. */
export function slotMap(routine, byId) {
  const map = {};
  if (!routine) return map;
  [...routine.AM, ...routine.PM].forEach((s) => {
    if (s.slot && SLOTS[s.slot] && byId[s.productId] && !map[s.slot]) map[s.slot] = byId[s.productId];
  });
  return map;
}

export function stepFrequency(product, time = 'PM') {
  if (product.acid || product.retinoid) return time === 'AM' ? '2–3 mornings a week' : '2–3 evenings a week';
  if (product.time === 'PM (weekly)') return 'once a week';
  if (product.time === 'PM (2-3x week)') return '2–3 evenings a week';
  return 'every day';
}

const HOW_TO = {
  Cleanser: 'Massage onto damp skin for 30–60 seconds, rinse.',
  Toner: 'Pat a few drops onto clean skin with your hands or a cotton pad.',
  'Toner pad': 'Swipe one pad over clean, dry skin, avoiding the eye area.',
  Serum: 'Press a few drops into clean skin before your moisturiser.',
  Moisturiser: 'Smooth a pea-sized amount over face and neck.',
  Sunscreen: 'Two finger lengths for face and neck, last step every morning.',
  'Eye care': 'Tap a small amount around the eye area with your ring finger.',
  Exfoliant: 'Sweep over clean, dry skin with a cotton pad or your hands, avoiding the eye area.',
  Treatment: 'Apply a thin layer to clean skin before your moisturiser.',
  Mask: 'Use on clean skin as the pack describes, then moisturise.',
  Patch: 'Place on a clean, dry spot and leave it on for several hours.',
};

export const howToUse = (product) => HOW_TO[product.category] || '';

/* ---------- Conflicts and active nights ---------- */

// Unique acid/retinoid products in a list of steps.
const activesIn = (steps, byId) => {
  const seen = new Set();
  return steps
    .map((s) => byId[s.productId])
    .filter((p) => p && (p.acid || p.retinoid) && (seen.has(p.id) ? false : seen.add(p.id)));
};

/** Warnings when one evening mixes strong actives. */
export function conflicts(routine, byId) {
  if (!routine) return [];
  const pm = activesIn(routine.PM, byId);
  const retinoids = pm.filter((p) => p.retinoid);
  const acids = pm.filter((p) => p.acid && !p.retinoid);
  const out = [];
  if (retinoids.length && acids.length) {
    out.push(`${retinoids[0].name} (retinoid) and ${acids[0].name} (exfoliating acid) are both in your evening routine. Use them on alternating nights, never on the same evening.`);
  }
  if (acids.length >= 2) {
    out.push(`You have ${acids.length} exfoliating-acid products in the evening. Use one per night and alternate them.`);
  }
  if (retinoids.length >= 2) {
    out.push(`You have ${retinoids.length} retinoid products in the evening. Pick one, or alternate them.`);
  }
  activesIn(routine.AM, byId).forEach((p) => {
    out.push(`${p.name} contains ${p.retinoid ? 'a retinoid' : 'an exfoliating acid'}. SkinMatch keeps strong actives to the evening – consider moving it to your evening routine.`);
  });
  return out;
}

const PLAN_DAYS = [['Mon', 'Wed', 'Fri'], ['Tue', 'Thu', 'Sat'], ['Sun']];

/** Which days each active product is used; other days are rest nights. */
export function activePlans(routine, byId) {
  if (!routine) return [];
  return activesIn([...routine.PM, ...routine.AM], byId)
    .map((p, i) => ({ product: p, days: PLAN_DAYS[Math.min(i, PLAN_DAYS.length - 1)] }));
}

// Masks and other non-daily products get fixed days too.
function nonDailyDays(product) {
  if (product.time === 'PM (weekly)') return ['Sun'];
  if (product.time === 'PM (2-3x week)') return ['Mon', 'Wed', 'Fri'];
  return null;
}

export function restNights(plans) {
  const used = new Set(plans.flatMap((p) => p.days));
  return WEEK.filter((d) => !used.has(d));
}

/** Steps for a time of day on a date; actives and non-daily products are skipped on their rest days. */
export function stepsFor(routine, time, date, byId) {
  if (!routine) return [];
  const plans = activePlans(routine, byId);
  const today = dayName(date);
  return routine[time].map((s, index) => {
    const product = byId[s.productId];
    if (!product) return null;
    const days = plans.find((x) => x.product.id === s.productId)?.days || nonDailyDays(product);
    return { ...s, index, product, days, rest: Boolean(days && !days.includes(today)) };
  }).filter(Boolean);
}

/* The routine day starts at 04:00, so an evening routine done after midnight still counts for that evening. */
export function routineDate(now = new Date()) {
  return now.getHours() < 4 ? addDays(now, -1) : now;
}

/** Morning view until 14:00, evening after (and until 04:00). */
export function autoTime(now = new Date()) {
  const h = now.getHours();
  return h >= 4 && h < 14 ? 'AM' : 'PM';
}

/* ---------- Daily log and streak ---------- */

export function dayLog(store, key) {
  return store.log[key] || { AM: [], PM: [], amDone: false, pmDone: false };
}

/** Ticks or unticks a step and stores whether that routine is complete. */
export function toggleStep(store, byId, time, productId, date = new Date()) {
  const key = dateKey(date);
  const entry = { ...dayLog(store, key) };
  const list = new Set(entry[time]);
  if (list.has(productId)) list.delete(productId); else list.add(productId);
  entry[time] = [...list];
  store.log[key] = entry;
  return refreshDay(store, byId, date)[time === 'AM' ? 'amDone' : 'pmDone'];
}

/** Recomputes whether each routine is complete for a day (after ticks or routine edits). */
export function refreshDay(store, byId, date = routineDate()) {
  const key = dateKey(date);
  const entry = { ...dayLog(store, key) };
  ['AM', 'PM'].forEach((time) => {
    const ticked = new Set(entry[time]);
    const required = stepsFor(store.routine, time, date, byId).filter((s) => !s.rest);
    const done = required.length > 0 && required.every((s) => ticked.has(s.productId));
    entry[time === 'AM' ? 'amDone' : 'pmDone'] = done;
  });
  if (store.log[key] || entry.AM.length || entry.PM.length) store.log[key] = entry;
  return entry;
}

/** 0 = nothing, 1 = one routine done, 2 = both done. */
export function dayLevel(store, key) {
  const e = store.log[key];
  if (!e) return 0;
  return (e.amDone ? 1 : 0) + (e.pmDone ? 1 : 0);
}

/** Days in a row with at least one finished routine (today counts once it has one). */
export function streak(store, today = routineDate()) {
  let d = today;
  if (dayLevel(store, dateKey(d)) === 0) d = addDays(d, -1);
  let n = 0;
  while (dayLevel(store, dateKey(d)) > 0 && n < 3650) {
    n += 1;
    d = addDays(d, -1);
  }
  return n;
}

export function lastDays(n, today = new Date()) {
  return Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
}

/** Number of products that differ between two saved routines. */
export function changedCount(oldRoutine, newRoutine) {
  const a = new Set(routineIds(oldRoutine));
  const b = new Set(routineIds(newRoutine));
  const added = [...b].filter((id) => !a.has(id)).length;
  const removed = [...a].filter((id) => !b.has(id)).length;
  return Math.max(added, removed);
}
