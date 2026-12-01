/* Local content written in SkinMatch's own words: the disclaimer, daily tips and the ingredient glossary.
   General cosmetic information only – no medical claims. */

/* ---------- Disclaimer ---------- */
// The only place for this wording. `short` sits under buttons and lists (see disclaimerNote in ui.js);
// `full` is shown on About, in Settings and in the "Read the full disclaimer" sheet.
// README.md repeats the full text – keep the two in sync.

export const DISCLAIMER = {
  title: 'Disclaimer',
  short: "SkinMatch gives cosmetic guidance, not medical advice, and doesn't replace a dermatologist. Patch-test new products.",
  full: [
    'SkinMatch is not medical advice and does not replace a dermatologist.',
    'If you have a skin condition, acne (especially painful, deep or long-lasting breakouts), irritation or any change in your skin that worries you, see a dermatologist or a doctor.',
    "Product information – ingredients, skin types, prices, and vegan, cruelty-free or fragrance-free status – comes from manufacturers' and retailers' websites, not from user reviews or opinions. It may be incomplete or out of date, so always check the product label before use.",
    'Every skin reacts differently. Patch-test new products. The SkinMatch team is not responsible for any adverse reactions or side effects from using the recommended products.',
  ],
};

/* ---------- Tips of the day (30) ---------- */
// `types` / `concerns` limit a tip to matching users; tips without them suit everyone.

export const TIPS = [
  { text: 'Apply products from the thinnest to the thickest texture: toner, serum, then moisturiser.' },
  { text: 'Sunscreen is the last step of your morning routine, even on cloudy days.' },
  { text: 'Use two finger lengths of sunscreen for your face and neck – most people use too little.' },
  { text: 'Reapply sunscreen every two hours when you spend the day outside.' },
  { text: 'Introduce one new product at a time, so you know what your skin likes.' },
  { text: 'Patch-test a new product behind your ear or on your jaw for 2–3 days first.' },
  { text: 'Lukewarm water is kinder to your skin than hot water when you cleanse.' },
  { text: 'Pat your face dry with a clean towel instead of rubbing it.' },
  { text: 'Give a new routine 4–6 weeks before you judge the results.' },
  { text: 'Wash pillowcases weekly – they collect oil and product residue.' },
  { text: 'Keep your phone screen clean; it touches your cheek every day.' },
  { text: 'Apply moisturiser to slightly damp skin to help it feel more hydrated.' },
  { text: 'Use vitamin C serum on clean, dry skin before moisturiser in the morning.', concerns: ['pigmentation', 'dullness'] },
  { text: 'Dark marks fade slowly – daily sunscreen keeps them from getting darker.', concerns: ['pigmentation'] },
  { text: 'Alpha arbutin and niacinamide work well together for an even tone.', concerns: ['pigmentation', 'dullness'] },
  { text: 'Use exfoliating acids only on the evenings in your plan, never every night at the start.', concerns: ['texture', 'pores_blackheads'] },
  { text: "Don't squeeze blackheads – a gentle BHA product and patience work better.", concerns: ['pores_blackheads'] },
  { text: 'A pimple patch keeps your hands off a spot and protects it overnight.', concerns: ['acne_blemishes'] },
  { text: 'Change your cleanser before adding more actives when your skin feels tight.', concerns: ['dryness', 'acne_blemishes'] },
  { text: 'Hyaluronic acid serums work best under a moisturiser that seals the water in.', concerns: ['dryness'] },
  { text: 'A thicker layer of moisturiser at night can help skin that feels tight.', types: ['dry'] },
  { text: 'Skip foaming cleansers in winter if your skin feels tight afterwards.', types: ['dry', 'normal'] },
  { text: 'Oily skin still needs moisturiser – a light gel texture is enough.', types: ['oily', 'combination'] },
  { text: 'Blotting papers lift midday shine without disturbing your sunscreen.', types: ['oily', 'combination'] },
  { text: 'You can use a lighter moisturiser on your T-zone and more on your cheeks.', types: ['combination'] },
  { text: 'Cool water and fragrance-light products are usually easier on reactive skin.', concerns: ['sensitivity_redness'] },
  { text: 'Fewer steps is often better for redness – keep the routine short and steady.', concerns: ['sensitivity_redness'] },
  { text: 'Retinoids go on in the evening, and sunscreen the next morning is a must.', concerns: ['fine_lines', 'texture'] },
  { text: 'Fine lines show less when skin is well hydrated – keep moisturiser in both routines.', concerns: ['fine_lines'] },
  { text: 'Sleep and water show on your skin too – a routine is only one part of the picture.' },
];

export function tipOfTheDay(profile, date = new Date()) {
  const fits = (t) => (!t.types && !t.concerns) ||
    (profile && ((t.types || []).includes(profile.type) || (t.concerns || []).some((c) => profile.concerns.includes(c))));
  const pool = TIPS.filter(fits);
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date - start) / 86400000);
  return pool[dayOfYear % pool.length].text;
}

/* ---------- Ingredient glossary ---------- */
// `match` = regular expressions tested against each key ingredient from the CSV.

export const GLOSSARY = [
  {
    id: 'niacinamide', name: 'Niacinamide', match: [/niacinamide/i],
    what: 'A form of vitamin B3. It helps balance oil, makes pores look smaller and supports an even skin tone.',
    goodFor: ['oiliness', 'pores_blackheads', 'pigmentation', 'acne_blemishes'],
    often: 'Morning and evening.',
    avoid: 'Works well with most ingredients. If a high strength stings, use it once a day.',
  },
  {
    id: 'zinc', name: 'Zinc PCA', match: [/zinc/i],
    what: 'A zinc salt often paired with niacinamide to help control shine.',
    goodFor: ['oiliness', 'acne_blemishes'],
    often: 'Morning and evening.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'hyaluronic-acid', name: 'Hyaluronic acid', match: [/hyaluronic/i],
    what: 'A humectant that draws water into the top layers of skin, so it feels plumper and less tight. Despite the name it is not an exfoliating acid.',
    goodFor: ['dryness', 'fine_lines'],
    often: 'Morning and evening, on damp skin, followed by moisturiser.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'panthenol', name: 'Panthenol (vitamin B5)', match: [/panthenol/i],
    what: 'A soothing, moisturising ingredient that helps skin feel comfortable.',
    goodFor: ['dryness', 'barrier', 'sensitivity_redness'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'vitamin-c', name: 'Vitamin C', match: [/vitamin c/i],
    what: 'An antioxidant that brightens dull skin and helps fade the look of dark spots over time.',
    goodFor: ['pigmentation', 'dullness'],
    often: 'Usually in the morning, under sunscreen.',
    avoid: 'Use it on different nights from exfoliating acids or retinoids if your skin feels sensitive.',
  },
  {
    id: 'alpha-arbutin', name: 'Alpha arbutin', match: [/arbutin/i],
    what: 'A brightening ingredient that targets the look of dark spots and uneven tone.',
    goodFor: ['pigmentation', 'dullness'],
    often: 'Morning and evening.',
    avoid: 'No common conflicts. Daily sunscreen helps it work.',
  },
  {
    id: 'bha', name: 'BHA (salicylic acid)', match: [/salicylic/i, /\bbha\b/i],
    what: 'An oil-soluble exfoliating acid that works inside pores, so it helps with blackheads and clogged pores.',
    goodFor: ['pores_blackheads', 'acne_blemishes', 'oiliness'],
    often: 'Start 2–3 evenings a week.',
    avoid: "Don't use it on the same evening as a retinoid or another exfoliating acid.",
    pregnancy: 'Left out of SkinMatch routines during pregnancy and breastfeeding – check with your doctor.',
  },
  {
    id: 'aha', name: 'AHA (glycolic acid)', match: [/glycolic/i, /\baha\b/i],
    what: 'Water-soluble exfoliating acids that smooth the surface of the skin and help it look brighter.',
    goodFor: ['texture', 'dullness'],
    often: 'Start 2–3 evenings a week.',
    avoid: "Don't use it on the same evening as a retinoid or another exfoliating acid. Wear sunscreen the next day.",
    pregnancy: 'Left out of SkinMatch routines during pregnancy and breastfeeding – check with your doctor.',
  },
  {
    id: 'retinoids', name: 'Retinol and retinal', match: [/retinol/i, /retinal/i],
    what: 'Vitamin A ingredients that help with fine lines and uneven texture. They take time and can cause dryness at the start.',
    goodFor: ['fine_lines', 'texture'],
    often: 'Evenings only, start 2–3 times a week. Always sunscreen the next morning.',
    avoid: "Don't use on the same evening as exfoliating acids.",
    pregnancy: 'Not advised during pregnancy and breastfeeding.',
  },
  {
    id: 'azelaic-acid', name: 'Azelaic acid', match: [/azelaic/i],
    what: 'A multi-tasking ingredient that helps with redness, breakouts and an uneven tone.',
    goodFor: ['sensitivity_redness', 'acne_blemishes', 'pigmentation'],
    often: 'Once or twice a day.',
    avoid: 'Can tingle at first – start once a day.',
  },
  {
    id: 'centella', name: 'Centella asiatica and madecassoside', match: [/centella/i, /madecassoside/i],
    what: 'A plant extract (also called cica) known for calming and comforting stressed skin.',
    goodFor: ['sensitivity_redness', 'barrier'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'ceramides', name: 'Ceramides', match: [/ceramide/i],
    what: 'Lipids that are naturally part of the skin barrier. Products with ceramides help skin hold on to moisture.',
    goodFor: ['barrier', 'dryness'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'snail-mucin', name: 'Snail mucin', match: [/snail/i],
    what: 'A hydrating, cushiony ingredient for comfortable, bouncy-feeling skin.',
    goodFor: ['dryness', 'barrier'],
    often: 'Morning and evening.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'squalane', name: 'Squalane', match: [/squalane/i],
    what: 'A light, skin-friendly oil that softens skin and helps melt away makeup in cleansers.',
    goodFor: ['dryness'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'caffeine', name: 'Caffeine and EGCG', match: [/caffeine/i, /egcg/i],
    what: 'Used in eye products to make the eye area look less puffy and tired.',
    goodFor: ['eye_area'],
    often: 'Morning and evening.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'uv-filters', name: 'UV filters', match: [/uv filters/i],
    what: 'The ingredients in sunscreen that protect skin from UV light. SPF50+ means high protection.',
    goodFor: ['sun_protection', 'pigmentation'],
    often: 'Every morning, and reapply when you stay outside.',
    avoid: 'Use enough – two finger lengths for face and neck.',
  },
  {
    id: 'rice', name: 'Rice extract', match: [/rice/i],
    what: 'A gentle extract used for brighter, softer-looking skin.',
    goodFor: ['dullness'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'amino-acids', name: 'Amino acids', match: [/amino acid/i],
    what: 'Building blocks of the skin’s own moisturising factors; they help skin stay hydrated.',
    goodFor: ['dryness', 'barrier'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'lha', name: 'LHA (lipo-hydroxy acid)', match: [/\blha\b/i],
    what: 'A gentle, slow-acting relative of salicylic acid. It loosens dead skin cells so pores stay clearer and skin feels smoother.',
    goodFor: ['pores_blackheads', 'acne_blemishes', 'texture'],
    often: 'Once a day to start, building up slowly.',
    avoid: 'It is an exfoliating acid: skip other acids and retinoids on the same evening, and wear sunscreen.',
  },
  {
    id: 'enzymes', name: 'Fruit enzymes', match: [/enzyme/i],
    what: 'Enzymes such as papain that gently dissolve dead skin cells without scrubbing, for a smoother, brighter look.',
    goodFor: ['texture', 'pores_blackheads', 'dullness'],
    often: 'Every day in a cleanser, or as the product describes.',
    avoid: 'Gentler than acids, but sensitive skin may still want a rest day.',
  },
  {
    id: 'micellar-water', name: 'Micellar water', match: [/micellar/i],
    what: 'Water with tiny cleansing molecules that lift makeup, sunscreen and dirt on a cotton pad without rubbing.',
    goodFor: ['makeup_removal', 'sensitivity_redness'],
    often: 'Evenings as the first cleansing step, or as a quick morning cleanse.',
    avoid: 'After heavy or waterproof makeup, follow with your regular cleanser.',
  },
  {
    id: 'glycerin', name: 'Glycerin', match: [/glycerin/i],
    what: 'A classic humectant that pulls water into the skin and helps it stay soft and comfortable.',
    goodFor: ['dryness', 'barrier'],
    often: 'Morning and evening.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'lipids', name: 'Lipids and emollients', match: [/lipids/i, /emollient/i, /shea/i],
    what: 'Fats and butters, such as shea butter, that soften skin and fill the gaps between skin cells so it holds on to water.',
    goodFor: ['dryness', 'barrier'],
    often: 'Every day, in your moisturiser.',
    avoid: 'Rich textures can feel heavy on oily skin – use a thin layer.',
  },
  {
    id: 'aloe', name: 'Aloe vera', match: [/aloe/i],
    what: 'A watery plant gel that hydrates and helps skin feel calm and refreshed.',
    goodFor: ['dryness', 'sensitivity_redness'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'thermal-water', name: 'Thermal water', match: [/thermal water/i],
    what: 'Mineral-rich spring water used as a soothing base in products for sensitive skin.',
    goodFor: ['sensitivity_redness'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'neurosensine', name: 'Neurosensine', match: [/neurosensine/i],
    what: 'A soothing ingredient used in creams for very reactive skin that tingles or tightens easily.',
    goodFor: ['sensitivity_redness'],
    often: 'Morning and evening.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'calendula', name: 'Calendula', match: [/calendula/i],
    what: 'A marigold extract with a long history in creams that comfort dry, easily irritated skin.',
    goodFor: ['dryness', 'sensitivity_redness'],
    often: 'Every day.',
    avoid: 'Skip it if you are allergic to daisy-family plants.',
  },
  {
    id: 'cucumber', name: 'Cucumber extract', match: [/cucumber/i],
    what: 'A light, refreshing extract that helps skin feel calm.',
    goodFor: ['sensitivity_redness'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'peat', name: 'Tołpa peat extract', match: [/peat/i],
    what: 'Tołpa\'s own extract from Polish peat, used across its Dermo Face line to keep skin calm and comfortable.',
    goodFor: ['sensitivity_redness', 'barrier'],
    often: 'As the product describes.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'manuka', name: 'Manuka leaf extract', match: [/manuka/i],
    what: 'A plant extract used in products for oily and combination skin for a fresh, balanced look.',
    goodFor: ['oiliness', 'pores_blackheads'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'piroctone', name: 'Piroctone olamine', match: [/piroctone/i],
    what: 'An ingredient used in anti-blemish creams to help keep breakout-prone skin clearer.',
    goodFor: ['acne_blemishes'],
    often: 'As the product describes.',
    avoid: 'If your skin feels dry or tight, use it once a day.',
  },
  {
    id: 'copper', name: 'Copper sulfate', match: [/copper/i],
    what: 'A mineral salt, often paired with zinc in cleansers for oily skin, for a fresh, clean feel.',
    goodFor: ['oiliness', 'acne_blemishes'],
    often: 'Every day, in a cleanser.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'milk-proteins', name: 'Goat\'s milk proteins', match: [/milk protein/i],
    what: 'Milk proteins that help skin feel soft and smooth.',
    goodFor: ['dryness'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'mexoryl', name: 'Mexoryl 400', match: [/mexoryl/i],
    what: 'A modern UV filter that also covers the longest UVA rays, which play a part in dark spots and skin ageing.',
    goodFor: ['sun_protection', 'pigmentation'],
    often: 'Every morning as the last step. Reapply when you are outdoors.',
    avoid: 'No common conflicts.',
  },
];

/** Glossary entries that match one key-ingredient string from the CSV. */
export function glossaryFor(ingredient) {
  return GLOSSARY.filter((g) => g.match.some((re) => re.test(ingredient)));
}

/** Products in the catalogue that contain a glossary ingredient. */
export function productsWith(entry, products) {
  return products.filter((p) => p.ingredients.some((ing) => entry.match.some((re) => re.test(ing))));
}
