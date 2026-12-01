/* Deterministic matching rules plus helpers that reuse them:
   match %, exclusion reasons, swap alternatives and similar products. */

import { joinList, capitalise } from './ui.js';

export const CONCERN_LABELS = {
  pigmentation: 'dark spots',
  pores_blackheads: 'blackheads & pores',
  acne_blemishes: 'breakouts',
  sensitivity_redness: 'redness',
  dryness: 'dryness',
  dullness: 'dullness',
  texture: 'texture',
  fine_lines: 'fine lines',
  oiliness: 'shine',
  barrier: 'skin barrier',
  eye_area: 'eye area',
  sun_protection: 'sun protection',
  makeup_removal: 'makeup removal',
};

export const SLOTS = {
  amCleanser:    { time: 'AM', kind: 'cleanser',    label: 'Cleanser',    categories: ['Cleanser'] },
  amSerum:       { time: 'AM', kind: 'serum',       label: 'Serum',       categories: ['Serum'] },
  amMoisturiser: { time: 'AM', kind: 'moisturiser', label: 'Moisturiser', categories: ['Moisturiser'] },
  amSunscreen:   { time: 'AM', kind: 'sunscreen',   label: 'SPF',         categories: ['Sunscreen'] },
  pmCleanser:    { time: 'PM', kind: 'cleanser',    label: 'Cleanser',    categories: ['Cleanser'] },
  pmTreatment:   { time: 'PM', kind: 'treatment',   label: 'Treatment',   categories: ['Serum', 'Toner', 'Toner pad', 'Exfoliant', 'Treatment'] },
  pmMoisturiser: { time: 'PM', kind: 'moisturiser', label: 'Moisturiser', categories: ['Moisturiser'] },
};

export const MINIMUM_SLOTS = ['amCleanser', 'amMoisturiser', 'amSunscreen', 'pmCleanser', 'pmMoisturiser'];
export const FULL_SLOTS = ['amCleanser', 'amSerum', 'amMoisturiser', 'amSunscreen', 'pmCleanser', 'pmTreatment', 'pmMoisturiser'];

// Same product in both slots of a pair = one bottle, so it gets a small bonus.
const SAME_PRODUCT_PAIRS = {
  amCleanser: 'pmCleanser', pmCleanser: 'amCleanser',
  amMoisturiser: 'pmMoisturiser', pmMoisturiser: 'amMoisturiser',
};

// Serum-like slots complement each other and never share a product.
const ACTIVE_SLOTS = ['amSerum', 'pmTreatment'];

export const NOTES = {
  patchTest: 'Patch-test new products for 2–3 days first.',
  redFlag: 'Your answers suggest painful, deep breakouts. Please see a dermatologist or a doctor – until then we show only a gentle basic routine.',
  pregnancy: 'We left out retinoids and exfoliating acids. Check new products with your doctor.',
  fragrance: 'We left out products that contain fragrance. For some products fragrance is not confirmed yet – check the label.',
  overBudget: 'This is over your budget – there is no cheaper option in our database for these steps.',
};

/* =========================================================
   Core rules
   ========================================================= */

export const isActive = (p) => p.retinoid || p.acid;

function passesSkinType(p, profile) {
  if (profile.ignoreSkinType) return true;
  return p.skinTypes.includes(profile.type) || p.skinTypes.includes('all');
}

function passesSafety(p, profile) {
  if (profile.fragrance && p.fragranceFree === 'no') return false;
  if ((profile.pregnant || profile.redFlag || profile.sensitive) && isActive(p)) return false;
  if (profile.under20 && p.retinoid) return false;
  return true;
}

function passesTime(p, time) {
  // Weekly / 2-3x week products are never part of the daily routine.
  if (time === 'AM' && p.time !== 'AM' && p.time !== 'AM+PM') return false;
  if (time === 'PM' && p.time !== 'PM' && p.time !== 'AM+PM') return false;
  return true;
}

export function passesHardFilters(p, profile, time) {
  return passesSkinType(p, profile) && passesTime(p, time) && passesSafety(p, profile);
}

/** `routine` is a map { slotKey: product }. */
export function isEligible(p, slotKey, profile, routine) {
  const slot = SLOTS[slotKey];
  if (!slot.categories.includes(p.category)) return false;
  if (!passesHardFilters(p, profile, slot.time)) return false;
  if (slot.kind === 'cleanser' && p.concerns.includes('makeup_removal')) return false;

  const others = Object.entries(routine).filter(([key, prod]) => key !== slotKey && prod);
  // Beginner rule: at most one acid/retinoid product, and only in the evening.
  if (isActive(p)) {
    if (slot.time !== 'PM') return false;
    if (others.some(([, prod]) => isActive(prod))) return false;
  }
  // Never the same serum twice.
  if (ACTIVE_SLOTS.includes(slotKey) &&
      others.some(([key, prod]) => ACTIVE_SLOTS.includes(key) && prod.id === p.id)) return false;
  return true;
}

export function baseScore(p, profile, covered = new Set()) {
  let score = 0;
  for (const tag of p.concerns) {
    const weight = profile.weights[tag] || 0;
    score += covered.has(tag) ? weight / 2 : weight;
  }
  if (p.skinTypes.includes(profile.type)) score += 1;
  if (profile.sensitive && p.skinTypes.includes('sensitive')) score += 2;
  return score;
}

export function slotScore(p, slotKey, profile, routine) {
  const slot = SLOTS[slotKey];
  let covered = new Set();
  if (ACTIVE_SLOTS.includes(slotKey)) {
    covered = new Set(ACTIVE_SLOTS
      .filter((key) => key !== slotKey && routine[key])
      .flatMap((key) => routine[key].concerns));
  }
  let score = baseScore(p, profile, covered);

  const has = (...tags) => tags.some((t) => p.concerns.includes(t));
  if (slot.kind === 'serum' && has('pigmentation', 'dullness')) score += 0.25;
  if (slot.kind === 'treatment' && has('pores_blackheads', 'acne_blemishes', 'texture')) score += 0.25;

  const pair = SAME_PRODUCT_PAIRS[slotKey];
  if (pair && routine[pair] && routine[pair].id === p.id) score += 0.5;
  return score;
}

// Highest score wins; ties go to the cheaper product (then the lower ID, so results are stable).
const byScoreThenPrice = (a, b) =>
  (Math.abs(b.score - a.score) > 1e-9 ? b.score - a.score : 0) ||
  a.product.price - b.product.price ||
  a.product.id.localeCompare(b.product.id);

export function rankForSlot(slotKey, products, profile, routine, priceBelow = Infinity) {
  return products
    .filter((p) => p.price < priceBelow && isEligible(p, slotKey, profile, routine))
    .map((p) => ({ product: p, score: slotScore(p, slotKey, profile, routine) }))
    .sort(byScoreThenPrice);
}

export function pickBest(slotKey, products, profile, routine, priceBelow = Infinity) {
  const ranked = rankForSlot(slotKey, products, profile, routine, priceBelow);
  return ranked.length ? ranked[0].product : null;
}

function uniqueProducts(routine) {
  const map = new Map();
  Object.values(routine).forEach((p) => { if (p) map.set(p.id, p); });
  return [...map.values()];
}

export const routineTotal = (routine) =>
  Math.round(uniqueProducts(routine).reduce((sum, p) => sum + p.price, 0) * 100) / 100;

function fitBudget(routine, products, profile) {
  const budget = profile.budgetMax;
  const locked = new Set();
  let guard = 0;

  while (routineTotal(routine) > budget && guard++ < 200) {
    const target = uniqueProducts(routine)
      .filter((p) => !locked.has(p.id))
      .sort((a, b) => b.price - a.price || a.id.localeCompare(b.id))[0];
    if (!target) break;

    const slotKeys = Object.keys(routine).filter((k) => routine[k] && routine[k].id === target.id);

    // Try the best-scoring cheaper alternative in each slot the product sits in.
    const attempt = { ...routine };
    for (const key of slotKeys) {
      const alt = pickBest(key, products, profile, attempt, target.price);
      if (alt) attempt[key] = alt;
    }
    if (routineTotal(attempt) < routineTotal(routine)) {
      Object.assign(routine, attempt);
      continue;
    }

    // No cheaper alternative: serum/treatment steps can be dropped.
    const droppable = slotKeys.filter((k) => ACTIVE_SLOTS.includes(k));
    if (droppable.length) {
      droppable.forEach((k) => { delete routine[k]; });
      continue;
    }
    locked.add(target.id);
  }
  return routineTotal(routine) > budget;
}

function pickExtras(products, profile) {
  const best = (list) => list
    .map((p) => ({ product: p, score: baseScore(p, profile) }))
    .sort(byScoreThenPrice)
    .map((x) => x.product)[0] || null;

  const extras = [];
  if (profile.hasBreakouts) {
    const patch = best(products.filter((p) =>
      p.category === 'Patch' && passesHardFilters(p, profile, 'PM')));
    if (patch) extras.push({ product: patch, label: 'Pimple patch', note: 'For the odd spot – use as needed.' });
  }
  const remover = best(products.filter((p) =>
    p.category === 'Cleanser' && p.concerns.includes('makeup_removal') && passesHardFilters(p, profile, 'PM')));
  if (remover) {
    extras.push({ product: remover, label: 'Makeup remover', note: 'Only if you wear makeup or sunscreen – use it before your evening cleanser.' });
  }
  return extras;
}

export function stepLabel(slotKey, product) {
  return SLOTS[slotKey].kind === 'treatment' ? product.category : SLOTS[slotKey].label;
}

export function buildRoutine(products, profile) {
  const slotKeys = profile.routineLength === 'full' ? FULL_SLOTS : MINIMUM_SLOTS;
  const routine = {};
  for (const key of slotKeys) {
    routine[key] = pickBest(key, products, profile, routine);
  }
  const overBudget = fitBudget(routine, products, profile);

  const steps = (time) => slotKeys
    .filter((k) => SLOTS[k].time === time && routine[k])
    .map((k) => ({ slot: k, label: stepLabel(k, routine[k]), product: routine[k] }));

  const am = steps('AM');
  const amIds = new Set(am.map((s) => s.product.id));
  const pm = steps('PM').map((s) => ({ ...s, sameAsAM: amIds.has(s.product.id) }));

  return {
    am,
    pm,
    total: routineTotal(routine),
    overBudget,
    extras: pickExtras(products, profile),
  };
}

/* =========================================================
   Explanations
   ========================================================= */

export function reasonFor(p, profile) {
  const clause = p.mainFunction.split(';')[0].trim();
  const matched = profile.concerns.filter((c) => p.concerns.includes(c));
  let text;
  if (matched.length) {
    text = `${clause} – targets your ${joinList(matched.map((c) => CONCERN_LABELS[c] || c))}.`;
  } else if (p.category === 'Sunscreen') {
    text = `${clause} – daily protection keeps marks and redness from getting worse.`;
  } else {
    text = `${clause}.`;
  }
  if (p.acid) text += ' Start 2–3 evenings a week.';
  if (p.retinoid) text += ' Evenings only, always SPF the next day.';
  return text;
}

export function profileSummary(profile) {
  const base = {
    dry: 'Your skin feels tight and gets rough patches, so your routine focuses on hydration and a comfortable skin barrier.',
    normal: 'Your skin stays fairly balanced through the day, so your routine keeps things simple and focuses on your goals.',
    combination: 'Shine shows up in your T-zone while your cheeks stay comfortable, so your routine balances oil without drying the rest of your face.',
    oily: 'Your skin gets shiny across the whole face, so your routine keeps oil in check with light textures.',
  }[profile.type];
  let extra = '';
  if (profile.sensitive) extra = ' It also reacts easily, so we left out exfoliating acids and retinoids.';
  else if (profile.acneProne && !profile.redFlag) extra = ' You get regular breakouts, so we favoured products that target them.';
  return base + extra;
}

/**
 * Placeholder for the AI step.
 * Returns the rule-based summary and reason lines only.
 * Later: send `profile` and the chosen product IDs (never personal data) to a
 * small server-side function that calls an LLM and returns friendlier wording.
 * The AI may only rephrase – product choice and prices stay rule-based and
 * must come from skinmatch_products.csv. Fall back to these lines on any error.
 */
export function explainWithAI(profile, routine) {
  const reasons = {};
  const all = [...routine.am, ...routine.pm, ...routine.extras].map((s) => s.product);
  all.forEach((p) => { reasons[p.id] = reasonFor(p, profile); });
  return { summary: profileSummary(profile), reasons };
}

export function buildNotes(profile, routine) {
  const warnings = [];
  if (profile.redFlag) warnings.push(NOTES.redFlag);
  if (profile.pregnant) warnings.push(NOTES.pregnancy);
  const info = [NOTES.patchTest];
  if (profile.fragrance) info.push(NOTES.fragrance);
  return { warnings, info, overBudget: routine.overBudget ? NOTES.overBudget : '' };
}

export const skinTypeTitle = (profile) =>
  `${capitalise(profile.type)}${profile.sensitive ? ', sensitive' : ''} skin`;

/* =========================================================
   Catalogue helpers (reuse the rules above)
   ========================================================= */

/** Why the user's hard filters exclude this product, or null. Safety reasons come first. */
export function exclusionReason(p, profile) {
  if (!profile) return null;
  if (profile.fragrance && p.fragranceFree === 'no') return 'Contains fragrance – you asked to avoid it';
  if (profile.pregnant && p.retinoid) return 'Contains a retinoid – not advised during pregnancy or breastfeeding';
  if (profile.pregnant && p.acid) return 'Contains an exfoliating acid – left out during pregnancy or breastfeeding';
  if (profile.redFlag && isActive(p)) return `Contains ${p.retinoid ? 'a retinoid' : 'an exfoliating acid'} – we keep things gentle until you see a dermatologist`;
  if (profile.sensitive && p.retinoid) return 'Contains a retinoid – can irritate sensitive skin';
  if (profile.sensitive && p.acid) return 'Contains an exfoliating acid – can irritate sensitive skin';
  if (profile.under20 && p.retinoid) return 'Contains a retinoid – not part of our routines under 20';
  if (!passesSkinType(p, profile)) {
    const types = p.skinTypes.filter((t) => t !== 'all');
    return `Made for ${joinList(types)} skin – not your ${profile.type} skin`;
  }
  return null;
}

/** True when the product is excluded for safety (never offer it, even as a swap). */
export function isSafetyExcluded(p, profile) {
  return Boolean(profile) && !passesSafety(p, profile);
}

const maxCache = new WeakMap();

function categoryMax(category, products, profile) {
  let perProfile = maxCache.get(profile);
  if (!perProfile) { perProfile = {}; maxCache.set(profile, perProfile); }
  if (perProfile[category] === undefined) {
    perProfile[category] = Math.max(0, ...products
      .filter((p) => p.category === category && !exclusionReason(p, profile))
      .map((p) => baseScore(p, profile)));
  }
  return perProfile[category];
}

/**
 * Match % = product score / best score in its category for this user, capped at 100.
 * One point is added on both sides so products with no matching concern still show a
 * small, honest match instead of 0%. Returns null for excluded products.
 */
export function matchPercent(p, profile, products) {
  if (!profile || exclusionReason(p, profile)) return null;
  const max = categoryMax(p.category, products, profile);
  return Math.min(100, Math.round(((baseScore(p, profile) + 1) / (max + 1)) * 100));
}

/** Plain-language pros and cons for the product page. */
export function fitReasons(p, profile) {
  const good = [];
  const bad = [];
  if (!profile) return { good, bad };
  const matched = profile.concerns.filter((c) => p.concerns.includes(c));
  if (matched.length) good.push(`Targets your ${joinList(matched.map((c) => CONCERN_LABELS[c]))}`);
  if (p.skinTypes.includes(profile.type)) good.push(`Made for ${profile.type} skin`);
  else if (p.skinTypes.includes('all')) good.push('Suitable for all skin types');
  if (profile.sensitive && p.skinTypes.includes('sensitive')) good.push('Lists sensitive skin as a fit');
  if (p.category === 'Sunscreen') good.push('Daily SPF protects your results');

  const reason = exclusionReason(p, profile);
  if (reason) bad.push(reason);
  if (!matched.length && p.category !== 'Sunscreen') bad.push("Doesn't target your main concerns");
  if (!reason && p.acid) bad.push('Contains an exfoliating acid – start 2–3 evenings a week');
  if (!reason && p.retinoid) bad.push('Contains a retinoid – evenings only, always SPF the next day');
  if (p.time.includes('weekly') || p.time.includes('2-3x')) bad.push('Not a daily product');
  return { good, bad };
}

/**
 * Next best products for a routine step. `slotMap` is { slotKey: product } for the
 * current routine. Rule-eligible products come first; if fewer than `count` exist,
 * the list is filled with same-category products that only miss the skin-type
 * rule (marked with a note). Safety-excluded products are never offered.
 */
export function alternativesFor(slotKey, currentId, products, profile, slotMap, count = 3, exclude = new Set()) {
  const ranked = rankForSlot(slotKey, products, profile, slotMap)
    .filter((x) => x.product.id !== currentId && !exclude.has(x.product.id))
    .map((x) => ({ ...x, note: '' }));
  if (ranked.length < count) {
    const used = new Set([currentId, ...exclude, ...ranked.map((x) => x.product.id)]);
    const relaxed = { ...profile, ignoreSkinType: true };
    const extra = products
      .filter((p) => !used.has(p.id) && isEligible(p, slotKey, relaxed, slotMap))
      .map((p) => ({ product: p, score: slotScore(p, slotKey, profile, slotMap), note: exclusionReason(p, profile) || '' }))
      .sort(byScoreThenPrice);
    ranked.push(...extra);
  }
  return ranked.slice(0, count);
}

/** Up to 4 products in the same category sharing a concern, cheaper first. */
export function similarProducts(p, products) {
  return products
    .filter((x) => x.id !== p.id && x.category === p.category && x.concerns.some((c) => p.concerns.includes(c)))
    .sort((a, b) => a.price - b.price || a.id.localeCompare(b.id))
    .slice(0, 4);
}

/** Which routine slot a product would fill at a time of day. */
export function slotFor(category, time) {
  const match = Object.entries(SLOTS).find(([, s]) => s.time === time && s.categories.includes(category));
  return match ? match[0] : null;
}
