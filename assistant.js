/* "Ask SkinMatch": the chat assistant. It answers questions about the user's own routine from
   the routine itself, the product sheet and the glossary – no server, no API key, works offline.
   When the app runs as a Claude artifact, askAssistant() asks Claude first (ai.js) and falls back
   to these rule-based answers if that fails. */

import { GLOSSARY, glossaryFor } from './content.js';
import { CONCERN_LABELS, fitReasons, skinTypeTitle } from './matching.js';
import { conflicts, activePlans, howToUse, routineCost, stepFrequency, toSavedRoutine } from './model.js';
import { formatPrice, productName, joinList } from './ui.js';
import { aiAsk, getAI } from './ai.js';

/* ---------- The routine the chat talks about ---------- */

/**
 * The routine to answer questions about: an unsaved quiz result first (the user is looking at it),
 * otherwise the saved routine. Null when there is no routine yet.
 */
export function routineContext(ctx) {
  const result = ctx.session.result;
  if (result && !result.saved) {
    const toStep = (time) => (s) => ({ time, label: s.label, product: s.product });
    const am = result.routine.am.map(toStep('AM'));
    const pm = result.routine.pm.map(toStep('PM'));
    return { profile: result.profile, am, pm, steps: [...am, ...pm], saved: toSavedRoutine(result.routine), total: result.routine.total, byId: ctx.byId };
  }
  if (!ctx.hasRoutine()) return null;
  const { routine, shelf } = ctx.store;
  const toStep = (time) => (s) => ({ time, label: s.step, product: ctx.byId[s.productId] });
  const am = routine.AM.map(toStep('AM')).filter((s) => s.product);
  const pm = routine.PM.map(toStep('PM')).filter((s) => s.product);
  return { profile: ctx.profile(), am, pm, steps: [...am, ...pm], saved: routine, total: routineCost(routine, ctx.byId, shelf), byId: ctx.byId };
}

const uniqueProducts = (steps) => [...new Map(steps.map((s) => [s.product.id, s.product])).values()];

/** Example questions shown as chips, made from the user's own routine. */
export function suggestions(context) {
  if (!context) return [];
  const products = uniqueProducts(context.steps);
  const serum = products.find((p) => p.category === 'Serum' || p.category === 'Treatment');
  const ingredient = products.flatMap((p) => p.ingredients).map((i) => glossaryFor(i)[0]).find(Boolean);
  return [
    'What order do I use my products?',
    serum ? `How do I use my ${serum.category.toLowerCase()}?` : 'How do I use my moisturiser?',
    'Can I use everything every day?',
    ingredient ? `What does ${ingredient.name.split(' (')[0].toLowerCase()} do?` : 'Why do I need SPF?',
    'How much does my routine cost?',
  ];
}

/* ---------- Question matching ---------- */

const RED_FLAG = /\b(pain|painful|hurts?|bleed\w*|rash\w*|infect\w*|isotretinoin|accutane|roaccutane|antibiotic\w*|steroid\w*|cortisone|eczema|psoriasis|rosacea|dermatitis|cyst\w*|swollen|swelling|burn\w*|blister\w*|allerg\w*|medication|medicine|prescription)\b/i;
const PREGNANT = /\b(pregnan\w*|breastfeed\w*|nursing)\b/i;
const GREETING = /^\s*(hi|hey|hello|hiya|cze[sś][cć]|thanks?|thank you|ok|okay)\b[\s!.?]*$/i;

const CATEGORY_WORDS = [
  ['Sunscreen', /\b(sunscreen|spf|sun ?cream|sun protection|sunblock)\b/i],
  ['Eye care', /\beye/i],
  ['Cleanser', /\b(cleanser|face ?wash|wash|cleansing|micellar)\b/i],
  ['Exfoliant', /\b(exfoliant|exfoliator|exfoliat\w*|peel\w*)\b/i],
  ['Toner', /\btoner\b/i],
  ['Serum', /\bserums?\b/i],
  ['Treatment', /\btreatments?\b/i],
  ['Moisturiser', /\b(moisturi[sz]er|moisturi[sz]ing|cream|lotion)\b/i],
];

// Glossary entries are found by name; a few have extra everyday words.
const INGREDIENT_WORDS = {
  retinoids: /\bretin(ol|al|oids?)\b/i,
  bha: /\b(bha|salicylic)\b/i,
  aha: /\b(aha|glycolic|lactic)\b/i,
  'vitamin-c': /\bvitamin c\b/i,
  'uv-filters': /\b(uv filters?|filters?)\b/i,
  centella: /\b(centella|cica|madecassoside)\b/i,
  lipids: /\b(lipids?|emollients?|shea)\b/i,
  'milk-proteins': /\bmilk\b/i,
};
const entryPattern = (entry) => INGREDIENT_WORDS[entry.id] || new RegExp(`\\b${entry.id.split('-')[0]}`, 'i');
const ingredientIn = (q) => GLOSSARY.find((e) => entryPattern(e).test(q));

// Words in product names that say nothing about which product is meant.
const GENERIC = new Set(['face', 'skin', 'cream', 'serum', 'with', 'the', 'and', 'for', 'gel', 'spf', 'toner', 'wash', 'lotion', 'facial', 'daily', 'water', 'fluid', 'moisturising', 'moisturizing', 'cleanser']);

/** Routine steps the question is about: named products first, then step types ("my serum"). */
function stepsMentioned(q, context) {
  const lower = q.toLowerCase();
  const named = context.steps.filter(({ product: p }) => {
    if (lower.includes(p.brand.toLowerCase())) return true;
    return p.name.toLowerCase().split(/[^a-ząćęłńóśźż0-9]+/).some((w) => w.length >= 4 && !GENERIC.has(w) && lower.includes(w));
  });
  if (named.length) return named;
  const hit = CATEGORY_WORDS.find(([, re]) => re.test(q));
  return hit ? context.steps.filter((s) => s.product.category === hit[0]) : [];
}

/* ---------- Answers ---------- */

const say = (text, extra = {}) => ({ text, ...extra });

function stepLine(s, i) {
  return `${i + 1}. ${s.label}: ${productName(s.product)}`;
}

function aboutProduct(step, context, q) {
  const p = step.product;
  const when = whenInRoutine(p, context);
  const freq = stepFrequency(p, step.time);
  if (/\bwhy\b/i.test(q)) {
    const { good } = fitReasons(p, context.profile);
    return say(`${productName(p)} is in your routine because: ${good.length ? joinList(good.map((g) => g.charAt(0).toLowerCase() + g.slice(1))) : p.mainFunction.split(';')[0].trim().toLowerCase()}.`);
  }
  const lines = [
    `${productName(p)} is your ${step.label.toLowerCase()} – use it ${when === 'morning and evening' ? when : `in the ${when}`}, ${freq}.`,
    howToUse(p),
    `Key ingredients: ${p.keyIngredients}.`,
    `${p.size}, ${formatPrice(p.price)}.`,
  ];
  if (p.acid || p.retinoid) lines.push(`It contains ${p.retinoid ? 'a retinoid' : 'an exfoliating acid'}, so build up slowly and wear SPF every morning.`);
  return say(lines.filter(Boolean).join(' '), { productId: p.id });
}

function aboutIngredient(entry, context) {
  const inRoutine = uniqueProducts(context?.steps || []).filter((p) => p.ingredients.some((i) => entry.match.some((re) => re.test(i))));
  const lines = [`${entry.name}: ${entry.what}`, `How often: ${entry.often}`];
  if (entry.avoid && entry.avoid !== 'No common conflicts.') lines.push(entry.avoid);
  if (inRoutine.length) lines.push(`In your routine: ${joinList(inRoutine.map(productName))}.`);
  return say(lines.join(' '), { glossaryId: entry.id });
}

function routineOrder(context) {
  return say([
    'Morning:',
    ...context.am.map(stepLine),
    '',
    'Evening:',
    ...context.pm.map(stepLine),
    '',
    'Go from the thinnest texture to the thickest, and finish every morning with SPF.',
  ].join('\n'));
}

/** When this product is in the user's routine: "morning", "evening" or "morning and evening". */
function whenInRoutine(p, context) {
  const times = new Set(context.steps.filter((s) => s.product.id === p.id).map((s) => s.time));
  return times.size > 1 ? 'morning and evening' : times.has('AM') ? 'morning' : 'evening';
}

function frequencies(context) {
  const lines = uniqueProducts(context.steps).map((p) => {
    const time = context.steps.find((s) => s.product.id === p.id).time;
    return `• ${productName(p)}: ${stepFrequency(p, time)}, ${whenInRoutine(p, context)}`;
  });
  const plans = activePlans(context.saved, context.byId);
  if (plans.length) lines.push('', `Strong actives work best on set nights: ${plans.map((x) => `${x.product.name} on ${x.days.join(', ')}`).join('; ')}.`);
  return say(lines.join('\n'));
}

function clashes(context) {
  const found = conflicts(context.saved, context.byId);
  if (found.length) return say(found.join(' '));
  const actives = uniqueProducts(context.steps).filter((p) => p.acid || p.retinoid);
  return say(actives.length
    ? `Nothing in your routine clashes. ${joinList(actives.map((p) => p.name))} is your only strong active, so keep it to the evenings it's planned for and use SPF every morning.`
    : 'Nothing in your routine clashes – there are no strong actives like retinoids or exfoliating acids, so you can layer everything as listed.');
}

function cost(context) {
  const priciest = uniqueProducts(context.steps).sort((a, b) => b.price - a.price)[0];
  const budget = context.profile?.budgetMax;
  const fit = Number.isFinite(budget) ? (context.total <= budget ? ` That fits your ${budget} PLN budget.` : ` That's over your ${budget} PLN budget.`) : '';
  return say(`Your routine costs ${formatPrice(context.total)} in total – each product counted once, products you own left out.${fit} The most expensive step is ${productName(priciest)} (${formatPrice(priciest.price)}). To spend less, open the Routine tab and tap Swap on a step: SkinMatch shows cheaper matches.`);
}

const NOT_SURE = 'I can only help with your routine: the order of your steps, how to use each product, how often, what an ingredient does, what clashes and what it costs. Try one of the questions below.';

/** Rule-based answer. Returns { text, redFlag?, productId?, glossaryId? }. */
export function localAnswer(question, context) {
  const q = question.trim();
  if (!q) return say('Type a question about your routine.');
  if (RED_FLAG.test(q)) {
    return say('That sounds like something a dermatologist or a doctor should look at. SkinMatch gives cosmetic guidance only, so please check with them before you change your routine.', { redFlag: true });
  }
  if (PREGNANT.test(q)) {
    return say('Check every new product with your doctor while you are pregnant or breastfeeding. If you tell the quiz, SkinMatch leaves out retinoids and exfoliating acids – retake it from Home to update your routine.', { redFlag: true });
  }
  if (GREETING.test(q)) return say(context ? `Hi! Ask me anything about your ${skinTypeTitle(context.profile).toLowerCase()} routine.` : 'Hi! Take the quiz first, then ask me anything about your routine.');
  if (!context) return say('Take the quiz first – then I can answer questions about your own routine.');

  const entry = ingredientIn(q);
  const steps = stepsMentioned(q, context);
  const asksWhat = /\b(what|ingredient|good for|does it do|do\?)\b/i.test(q);

  if (entry && asksWhat && !steps.some((s) => s.product.name.toLowerCase().includes(entry.name.split(' ')[0].toLowerCase()))) return aboutIngredient(entry, context);
  if (/\b(together|mix\w*|combin\w*|layer\w*|clash\w*|conflict\w*|same (time|night|evening)|at once)\b/i.test(q)) return clashes(context);
  if (/\b(order|steps?|routine look|what do i use|which first)\b/i.test(q) && !steps.length) return routineOrder(context);
  if (/\b(how often|every ?day|daily|each day|frequency|times a week|twice)\b/i.test(q)) {
    return steps.length ? aboutProduct(steps[0], context, q) : frequencies(context);
  }
  if (/\b(cost|price|expensive|cheap\w*|budget|money|pln|z[lł])\b/i.test(q)) return cost(context);
  if (steps.length) return aboutProduct(steps[0], context, q);
  if (entry) return aboutIngredient(entry, context);
  if (/\b(how long|when will|results?|work\w*|purg\w*|worse)\b/i.test(q)) {
    return say('Give a new routine 4–6 weeks before you judge it – skin renews itself in about a month. Add one new product at a time. If something stings, burns or makes you break out more, stop using it.');
  }
  if (/\bpatch/i.test(q)) {
    return say('Patch-test each new product: put a little behind your ear or on your jaw once a day for 2–3 days. No redness or itching? You can use it on your face.');
  }
  if (/\b(swap|replace|change|don'?t like|another|instead)\b/i.test(q)) {
    return say('Open the Routine tab and tap Swap on any step – SkinMatch shows the next best matches for your skin, with the price difference.');
  }
  const concerns = context.profile?.concerns?.length ? ` Your routine focuses on ${joinList(context.profile.concerns.map((c) => CONCERN_LABELS[c] || c))}.` : '';
  return say(NOT_SURE + concerns);
}

/** Claude first when available (artifact), the rule-based assistant otherwise. */
export async function askAssistant(question, context) {
  if (context && await getAI()) {
    try {
      const { answer, redFlag } = await aiAsk(context.profile, context.steps, question);
      return { text: answer, redFlag, ai: true };
    } catch (err) {
      console.warn('[SkinMatch] AI answer unavailable, using the built-in assistant:', err?.code || err);
    }
  }
  return localAnswer(question, context);
}
