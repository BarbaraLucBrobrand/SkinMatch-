/* The 12 quiz questions and the profile scoring. */

export const QUESTIONS = [
  {
    id: 'q1', section: 'How your skin behaves', type: 'single',
    text: 'Wash your face with a gentle cleanser and apply nothing. How does it feel after 2–3 hours?',
    options: [
      { label: 'Tight or rough everywhere', points: 0 },
      { label: 'Comfortable', points: 1 },
      { label: 'Shiny on forehead and nose, normal or dry cheeks', points: 2 },
      { label: 'Shiny all over', points: 3 },
    ],
  },
  {
    id: 'q2', section: 'How your skin behaves', type: 'single',
    text: 'By midday, where do you see shine?',
    options: [
      { label: 'Nowhere', points: 0 },
      { label: 'Barely anywhere', points: 1 },
      { label: 'Only the T-zone (forehead, nose, chin)', points: 2, tZone: true },
      { label: 'Whole face', points: 3 },
    ],
  },
  {
    id: 'q3', section: 'How your skin behaves', type: 'single',
    text: 'How visible are your pores?',
    options: [
      { label: 'Hardly visible', points: 0 },
      { label: 'Small, visible up close', points: 1 },
      { label: 'Visible on the nose and around it', points: 2 },
      { label: 'Visible on nose and cheeks', points: 3 },
    ],
  },
  {
    id: 'q4', section: 'How your skin behaves', type: 'single',
    text: 'Do you get flaky or rough patches?',
    options: [
      { label: 'Often', points: 0 },
      { label: 'Sometimes, mostly in winter', points: 1 },
      { label: 'Rarely', points: 2 },
      { label: 'Never', points: 3 },
    ],
  },
  {
    id: 'q5', section: 'How your skin behaves', type: 'single',
    text: 'How does your skin react to new products?',
    options: [
      { label: 'Often stings, burns or turns red', points: 2 },
      { label: 'Sometimes', points: 1 },
      { label: 'Rarely or never', points: 0 },
    ],
  },
  {
    id: 'q6', section: 'How your skin behaves', type: 'single',
    text: 'Does your face get red easily (wind, heat, spicy food, stress)?',
    options: [
      { label: 'Yes, often', points: 2 },
      { label: 'Sometimes', points: 1 },
      { label: 'No', points: 0 },
    ],
  },
  {
    id: 'q7', section: 'How your skin behaves', type: 'single',
    text: 'How often do you get breakouts?',
    options: [
      { label: 'Rarely', points: 0 },
      { label: 'Occasionally, e.g. around my period', points: 1 },
      { label: 'Several spots every week', points: 2 },
      { label: 'Painful, deep spots that leave marks', points: 2, redFlag: true },
    ],
  },
  {
    id: 'q8', section: 'Your goals', type: 'rank', max: 3,
    text: 'What would you like to improve?',
    hint: 'Pick up to 3, in order of importance.',
    options: [
      { label: 'Dark spots or post-acne marks', value: 'pigmentation' },
      { label: 'Blackheads and pores', value: 'pores_blackheads' },
      { label: 'Breakouts', value: 'acne_blemishes' },
      { label: 'Redness', value: 'sensitivity_redness' },
      { label: 'Dehydration and tightness', value: 'dryness' },
      { label: 'Dull skin', value: 'dullness' },
      { label: 'Uneven texture', value: 'texture' },
      { label: 'Fine lines', value: 'fine_lines' },
    ],
  },
  {
    id: 'q9', section: 'About you', type: 'single',
    text: 'Your age range',
    options: [
      { label: 'Under 20', value: 'under_20' },
      { label: '20–29', value: '20-29' },
      { label: '30–39', value: '30-39' },
      { label: '40+', value: '40+' },
    ],
  },
  {
    id: 'q10', section: 'Your routine', type: 'single',
    text: 'Monthly skincare budget for the whole routine',
    options: [
      { label: 'Up to 100 PLN', value: 'up_to_100', max: 100, chip: 'Budget up to 100 PLN' },
      { label: '100–200 PLN', value: '100-200', max: 200, chip: 'Budget 100–200 PLN' },
      { label: '200–350 PLN', value: '200-350', max: 350, chip: 'Budget 200–350 PLN' },
      { label: 'No limit', value: 'no_limit', max: Infinity, chip: 'No budget limit' },
    ],
  },
  {
    id: 'q11', section: 'Your routine', type: 'single',
    text: 'How many steps are you up for?',
    options: [
      { label: 'Minimum (3 steps)', value: 'minimum' },
      { label: 'Full routine (4–5 steps)', value: 'full' },
    ],
  },
  {
    id: 'q12', section: 'Safety', type: 'multi',
    text: 'Anything to avoid?',
    hint: 'Select all that apply.',
    options: [
      { label: 'Fragrance', value: 'fragrance' },
      { label: "I'm pregnant or breastfeeding", value: 'pregnant_breastfeeding' },
      { label: 'Nothing', value: 'nothing', exclusive: true },
    ],
  },
];

export const QUESTION_BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

const RANK_WEIGHTS = [3, 2, 1];

const optionOf = (answers, qid) => QUESTION_BY_ID[qid].options[answers[qid]];

export function computeProfile(answers) {
  const oilScore = ['q1', 'q2', 'q3', 'q4'].reduce((sum, q) => sum + optionOf(answers, q).points, 0);
  let type = oilScore <= 3 ? 'dry' : oilScore <= 6 ? 'normal' : oilScore <= 9 ? 'combination' : 'oily';
  if (optionOf(answers, 'q2').tZone && oilScore >= 6 && oilScore <= 10) type = 'combination';

  const sensitive = optionOf(answers, 'q5').points + optionOf(answers, 'q6').points >= 3;
  const breakouts = optionOf(answers, 'q7');
  const acneProne = breakouts.points >= 2;
  const redFlag = Boolean(breakouts.redFlag);

  const ranked = answers.q8.map((i) => QUESTION_BY_ID.q8.options[i].value);
  const detected = [];
  if (type === 'oily' || type === 'combination') detected.push('oiliness');
  if (type === 'dry') detected.push('dryness');
  if (sensitive) detected.push('sensitivity_redness');
  if (acneProne) detected.push('acne_blemishes');
  const detectedOnly = detected.filter((c) => !ranked.includes(c));

  const weights = {};
  ranked.forEach((c, i) => { weights[c] = RANK_WEIGHTS[i]; });
  detectedOnly.forEach((c) => { weights[c] = 1; });

  const age = optionOf(answers, 'q9');
  const budget = optionOf(answers, 'q10');
  const avoid = answers.q12.map((i) => QUESTION_BY_ID.q12.options[i].value);

  return {
    type,
    oilScore,
    sensitive,
    acneProne,
    redFlag,
    ranked,
    detected: detectedOnly,
    concerns: [...ranked, ...detectedOnly],
    weights,
    ageRange: age.value,
    under20: age.value === 'under_20',
    budgetMax: budget.max,
    budgetLabel: budget.value,
    budgetChip: budget.chip,
    routineLength: redFlag ? 'minimum' : optionOf(answers, 'q11').value,
    avoid,
    pregnant: avoid.includes('pregnant_breastfeeding'),
    fragrance: avoid.includes('fragrance'),
    hasBreakouts: breakouts.points >= 1 || ranked.includes('acne_blemishes'),
  };
}

export function isAnswerComplete(answers) {
  return QUESTIONS.every((q) => (q.type === 'single'
    ? Number.isInteger(answers?.[q.id])
    : Array.isArray(answers?.[q.id]) && answers[q.id].length > 0));
}
