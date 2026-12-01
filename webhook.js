/* Make webhook (Google Sheets). Anonymous data only – never names, notes, photos or check-ins. */

import { MAKE_WEBHOOK_URL } from './config.js';

const yesNo = (b) => (b ? 'yes' : 'no');

function send(payload) {
  console.log('[SkinMatch] Webhook payload:', payload);
  if (!MAKE_WEBHOOK_URL) return;
  try {
    fetch(MAKE_WEBHOOK_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(payload),
    }).catch((err) => console.warn('[SkinMatch] Webhook failed:', err));
  } catch (err) {
    console.warn('[SkinMatch] Webhook failed:', err);
  }
}

/** Sent once when the result screen opens. */
export function sendQuizResult(profile, routine) {
  send({
    timestamp: new Date().toISOString(),
    skin_type: profile.type,
    oil_score: String(profile.oilScore),
    sensitive: yesNo(profile.sensitive),
    acne_prone: yesNo(profile.acneProne),
    red_flag: yesNo(profile.redFlag),
    concerns: profile.concerns.join(','),
    age_range: profile.ageRange,
    budget: profile.budgetLabel,
    routine_length: profile.routineLength,
    avoid: profile.avoid.join(','),
    am_products: routine.am.map((s) => s.product.id).join(','),
    pm_products: routine.pm.map((s) => s.product.id).join(','),
    total_pln: routine.total.toFixed(2),
  });
}

/** Sent when the user saves a routine. */
export function sendRoutineSaved(skinType, savedRoutine, total) {
  send({
    event: 'routine_saved',
    timestamp: new Date().toISOString(),
    skin_type: skinType,
    am_products: savedRoutine.AM.map((s) => s.productId).join(','),
    pm_products: savedRoutine.PM.map((s) => s.productId).join(','),
    total_pln: Number(total).toFixed(2),
  });
}
