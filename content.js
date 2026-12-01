/* Local content written in SkinMatch's own words: daily tips and the ingredient glossary.
   General cosmetic information only – no medical claims. */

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
    id: 'pha', name: 'PHA', match: [/\bpha\b/i],
    what: 'A larger, gentler exfoliating acid that works slowly on the surface of the skin.',
    goodFor: ['texture', 'pores_blackheads'],
    often: 'Start 2–3 evenings a week.',
    avoid: "Don't layer it with other exfoliating acids or a retinoid on the same evening.",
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
    what: 'A hydrating, cushiony ingredient popular in K-beauty for comfortable, bouncy-feeling skin.',
    goodFor: ['dryness', 'barrier'],
    often: 'Morning and evening.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'tea-tree', name: 'Tea tree', match: [/tea tree/i],
    what: 'A plant extract used in products for blemish-prone skin.',
    goodFor: ['acne_blemishes'],
    often: 'As the product describes.',
    avoid: 'Can irritate some people – patch-test first.',
  },
  {
    id: 'squalane', name: 'Squalane', match: [/squalane/i],
    what: 'A light, skin-friendly oil that softens skin and helps melt away makeup in cleansers.',
    goodFor: ['dryness'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'heartleaf', name: 'Heartleaf', match: [/heartleaf/i],
    what: 'A soothing plant extract (Houttuynia cordata) used to calm redness and refresh oily skin.',
    goodFor: ['sensitivity_redness', 'oiliness'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'propolis', name: 'Propolis', match: [/propolis/i],
    what: 'A resin made by bees, used for a calm, glowing look.',
    goodFor: ['acne_blemishes', 'dullness'],
    often: 'Every day.',
    avoid: 'Skip it if you react to bee products.',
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
    id: 'ginseng', name: 'Ginseng', match: [/ginseng/i],
    what: 'A root extract used for a nourished, radiant look.',
    goodFor: ['dullness', 'fine_lines'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'rice', name: 'Rice extract', match: [/rice/i],
    what: 'A gentle K-beauty favourite used for brighter, softer-looking skin.',
    goodFor: ['dullness'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'collagen', name: 'Collagen', match: [/collagen/i],
    what: 'In skincare it sits on the surface and helps hold water, so skin feels smoother and plumper.',
    goodFor: ['dryness', 'fine_lines'],
    often: 'As the product describes.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'resveratrol', name: 'Resveratrol', match: [/resveratrol/i],
    what: 'An antioxidant from plants, used in soothing and tone-evening products.',
    goodFor: ['sensitivity_redness', 'pigmentation'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'allantoin', name: 'Allantoin', match: [/allantoin/i],
    what: 'A soothing ingredient that helps rough skin feel softer.',
    goodFor: ['dryness', 'texture'],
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
    id: 'plant-oils', name: 'Plant oils', match: [/plant oils/i],
    what: 'In cleansing balms and oils they dissolve makeup, sunscreen and excess oil before you wash.',
    goodFor: ['makeup_removal'],
    often: 'Evenings, as the first cleansing step.',
    avoid: 'Follow with your regular cleanser.',
  },
  {
    id: 'hydrocolloid', name: 'Hydrocolloid', match: [/hydrocolloid/i],
    what: 'The material in pimple patches. It absorbs fluid and protects a spot from picking.',
    goodFor: ['acne_blemishes'],
    often: 'As needed, on a clean, dry spot.',
    avoid: 'Use on closed spots, not on broken or irritated skin.',
  },
  {
    id: 'green-plum', name: 'Green plum', match: [/green plum/i],
    what: 'A fruit extract used in Beauty of Joseon cleansers and toners for a fresh, clean feel.',
    goodFor: ['oiliness', 'texture'],
    often: 'As the product describes.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'mung-bean', name: 'Mung bean', match: [/mung bean/i],
    what: 'A K-beauty ingredient used in gentle cleansers to help lift oil and dirt.',
    goodFor: ['oiliness'],
    often: 'Every day, in a cleanser.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'sea-buckthorn', name: 'Sea buckthorn', match: [/sea buckthorn/i],
    what: 'A berry extract rich in vitamins, used in brightening products.',
    goodFor: ['dullness'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'birch-sap', name: 'Birch sap', match: [/birch/i],
    what: 'A watery tree sap used as a light, hydrating base.',
    goodFor: ['dryness'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'deep-sea-water', name: 'Deep sea water', match: [/sea water/i],
    what: 'A mineral-rich water used as a light, hydrating base in toners.',
    goodFor: ['dryness'],
    often: 'Every day.',
    avoid: 'No common conflicts.',
  },
  {
    id: 'probiotics', name: 'Probiotics', match: [/probiotic/i],
    what: 'Ferments and bacteria-derived ingredients used for a calm, balanced look.',
    goodFor: ['sensitivity_redness'],
    often: 'Every day.',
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
