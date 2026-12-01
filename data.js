/* Loads the product catalogue from skinmatch_products.csv (the only product source). */

export const CSV_URL = 'skinmatch_products.csv';

const split = (value) =>
  String(value || '').split(';').map((s) => s.trim().toLowerCase()).filter(Boolean);

export function toProduct(row) {
  return {
    id: row.product_id.trim(),
    brand: row.brand.trim(),
    name: row.product_name.trim(),
    category: row.category.trim(),
    mainFunction: row.main_function.trim(),
    keyIngredients: row.key_ingredients.trim(),
    ingredients: row.key_ingredients.split(';').map((s) => s.trim()).filter(Boolean),
    skinTypes: split(row.skin_types),
    concerns: split(row.concerns),
    time: row.time_of_day.trim(),
    size: row.size.trim(),
    price: parseFloat(String(row.price_pln).replace(',', '.')),
    retinoid: row.contains_retinoid.trim().toLowerCase() === 'yes',
    acid: row.contains_exfoliating_acid.trim().toLowerCase() === 'yes',
    url: row.product_url.trim(),
    fragranceFree: String(row.fragrance_free || '').trim().toLowerCase(),
  };
}

export async function loadProducts() {
  if (typeof Papa === 'undefined') throw new Error('PapaParse did not load');
  const response = await fetch(CSV_URL);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const text = await response.text();
  const parsed = Papa.parse(text, { header: true, skipEmptyLines: true });
  const products = parsed.data
    .filter((row) => row.product_id)
    .map(toProduct)
    .filter((p) => p.id && Number.isFinite(p.price));
  if (!products.length) throw new Error('No products found in the CSV');
  console.info(`[SkinMatch] Loaded ${products.length} products from ${CSV_URL}`);
  return products;
}

/** Number of distinct brands in the catalogue. */
export const brandCount = (products) => new Set(products.map((p) => p.brand)).size;

export const CATEGORIES = ['Cleanser', 'Toner', 'Exfoliant', 'Serum', 'Treatment', 'Moisturiser', 'Sunscreen', 'Eye care'];
export const SKIN_TYPES = ['dry', 'normal', 'combination', 'oily', 'sensitive'];

/** Human description of a product's time_of_day value. */
export function timeLabel(time) {
  return {
    AM: 'Morning',
    PM: 'Evening',
    'AM+PM': 'Morning and evening',
    'PM (weekly)': 'Evening, once a week',
    'PM (2-3x week)': 'Evening, 2–3 times a week',
  }[time] || time;
}

export const usableAM = (p) => p.time === 'AM' || p.time === 'AM+PM';
export const usablePM = (p) => p.time.startsWith('PM') || p.time === 'AM+PM';
