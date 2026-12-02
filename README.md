# SkinMatch

**Skincare that matches your skin.** SkinMatch is a budget-first skincare app for beginners in Poland. Answer 12 quick questions about how your skin behaves, and it works out your skin type and builds a morning and evening routine from 50 real products by 10 brands, with prices in PLN and within your monthly budget.

**Live app:** [Open SkinMatch →](https://barbaralucbrobrand.github.io/SkinMatch-/#welcome)

## Disclaimer

<!-- Same wording as DISCLAIMER.full in content.js – keep them in sync. -->

- SkinMatch is not medical advice and does not replace a dermatologist.
- If you have a skin condition, acne (especially painful, deep or long-lasting breakouts), irritation or any change in your skin that worries you, see a dermatologist or a doctor.
- Product information – ingredients, skin types, prices, and vegan, cruelty-free or fragrance-free status – comes from manufacturers' and retailers' websites, not from user reviews or opinions. It may be incomplete or out of date, so always check the product label before use.
- Every skin reacts differently. Patch-test new products. The SkinMatch team is not responsible for any adverse reactions or side effects from using the recommended products.

[![Watch the 44-second intro video (SkinMatch final version)](docs/media/skinmatch-intro-cover.png)](docs/media/skinmatch-intro.mp4)

<p>
  <img src="docs/screenshots/start.png" alt="Start screen" width="200">
  <img src="docs/screenshots/quiz-q1-selected.png" alt="Quiz question" width="200">
  <img src="docs/screenshots/result-top.png" alt="Matched routine" width="200">
  <img src="docs/screenshots/home-checklist.png" alt="Daily checklist" width="200">
</p>

## Features

- **Skin-type quiz**: 12 questions about shine, pores, flaky patches, reactions and breakouts. You never have to pick your skin type yourself.
- **Matched routine**: a morning and evening routine that fits your concerns, safety rules and budget. You can save it, copy it, and compare it with a new result when you retake the quiz.
- **Home**: today's morning and evening checklist, streak, SPF reminder, tip of the day and an active-ingredient planner (active nights vs rest nights).
- **Routine editor**: swap a product for one of the 3 next-best matches, mark products you already own, add your own products, reorder or remove steps, check for retinoid and acid conflicts, and see the monthly cost against your budget.
- **Explore**: search by brand, product or ingredient; filter by category, skin type, concern, price, AM/PM, no retinoids or no acids; see match % and why a product is not recommended for you.
- **Product pages**: why a product fits (or might not), ingredients linked to the glossary, favourites, shopping list and shop links.
- **Ingredient glossary**: plain-language entries for the key ingredients in the catalogue.
- **Ask SkinMatch (chat)**: ask about your own routine – the order of steps, how to use a product, how often, what an ingredient does, what clashes and what it costs. Answers come from your routine, the product sheet and the glossary, so it works offline with no account or API key. Questions about pain, rashes or medication get a clear "see a dermatologist". When SkinMatch runs as a Claude artifact, Claude answers instead (`ai.js`).
- **SkinMatch card**: a Story-sized image of your skin type, routine and total that you can save or send to friends. It opens after you save a routine, and from Profile.
- **Progress**: a 10-second daily check-in, a 30-day skin score chart, a calendar, photo comparison and insights after 7 check-ins.
- **Installable PWA**: works offline after the first visit.

## Product catalogue

[`skinmatch_products.csv`](skinmatch_products.csv) is the app's only product source: 50 products (P001–P050) from 10 pharmacy and drugstore brands (The Ordinary, CeraVe, La Roche-Posay, Bioderma, Garnier, Paula's Choice, COSRX, Tołpa, Ziaja, Nacomi), priced from 8.99 to 289.00 PLN.

| Brand | Products | Brand | Products |
| --- | ---: | --- | ---: |
| The Ordinary | 10 | Tołpa | 5 |
| La Roche-Posay | 7 | Ziaja | 5 |
| CeraVe | 6 | Nacomi | 3 |
| Bioderma | 5 | Paula's Choice | 2 |
| Garnier | 5 | COSRX | 2 |

Each row holds the brand, name, category, main function, key ingredients, suitable skin types, concerns, time of day, size, price in PLN, whether it contains a retinoid or an exfoliating acid, a link to a Polish shop, and notes such as routine step, cautions, and whether it is vegan, cruelty-free or fragrance-free. To change the catalogue, edit the CSV. The welcome screen, onboarding and About screen take their product and brand counts from it.

## Tech stack

Plain HTML, CSS and JavaScript (ES modules), with no framework, no build step and no backend.

- [PapaParse](https://www.papaparse.com/) (from cdnjs) parses the CSV.
- Fraunces and Inter come from Google Fonts.
- `localStorage` and IndexedDB keep all user data on the device.
- A service worker and web manifest make it an installable, offline-capable PWA.

## Project structure

| Path | What it does |
| --- | --- |
| `index.html` | Page shell, fonts, PapaParse |
| `styles.css` | Design tokens (light and dark) and all styles |
| `app.js` | Hash router, shared state, tab bar, reminders |
| `quiz.js` | The 12 questions and profile scoring |
| `matching.js` | Matching rules, match %, exclusion reasons, swap alternatives |
| `model.js` | Saved-routine helpers: cost, conflicts, active nights, log, streak |
| `data.js` | CSV loading and catalogue helpers |
| `storage.js` | `localStorage` (`skinmatch:v1`) and IndexedDB photos |
| `content.js` | Disclaimer, tips of the day and the ingredient glossary |
| `assistant.js` | Ask SkinMatch: the built-in chat answers |
| `ai.js` | Optional Claude answers and explanations (only inside a Claude artifact) |
| `share.js` | The SkinMatch card (canvas image, save and share) |
| `webhook.js`, `config.js` | Optional anonymous results to Google Sheets via Make |
| `ui.js` | Icons, bottom sheet, toast, formatting helpers |
| `screens/` | One module per screen |
| `manifest.webmanifest`, `service-worker.js`, `icons/` | PWA |
| `vercel.json` | Vercel headers (service worker is never cached) |
| `docs/` | Screenshots and the intro video for this README |

## Run locally

The app loads modules and the CSV with `fetch`, which doesn't work from `file://`, so serve the folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. On a laptop the app keeps its phone size: a 480 px column centred on the page.

## Deploy

### Vercel

1. In Vercel, choose **Add New → Project** and import this GitHub repository.
2. Keep the defaults: **Framework Preset: Other**, no build command, output directory `./`.
3. Click **Deploy**. Every push to `main` deploys again.

Or from the terminal: `npx vercel --prod`.

### GitHub Pages

1. Open **Settings → Pages** in the repository.
2. Choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
3. The app goes live at `https://<username>.github.io/<repo>/`. All paths are relative, so it works from a sub-folder.

### Install on a phone

Installing needs HTTPS, so use the deployed link.

- **iPhone (Safari):** tap **Share → Add to Home Screen**.
- **Android (Chrome):** tap **⋮ → Install app**.

## How the matching works

- Skin type comes from an oil score (Q1–Q4), sensitivity from Q5 and Q6, and breakouts from Q7.
- Products are filtered by skin type, time of day, pregnancy, sensitivity, age, and a beginner rule: at most one exfoliating acid or retinoid, used in the evening only.
- Each step picks the highest-scoring product for your ranked concerns. Ties go to the cheaper product. If the routine is over budget, the most expensive product is swapped for a cheaper match until it fits.
- **Match %** in Explore is the product's score divided by the best score in its category for you. One point is added to both, so products that fit your skin but not your concerns don't show 0%.
- **Swap** lists the next best matches. Products excluded for safety reasons are never offered.

## Privacy

Everything stays on the device. Profile, routine, check-ins, lists and settings are one JSON object in `localStorage` under `skinmatch:v1`, and diary photos are stored in IndexedDB. **Settings → Export my data** copies the JSON, and **Reset everything** deletes it.

The app sends no data unless `MAKE_WEBHOOK_URL` is set in `config.js`. When it is set, two anonymous events are sent. They never include names, notes, photos or check-ins:

- **Quiz result:** `timestamp, skin_type, oil_score, sensitive, acne_prone, red_flag, concerns, age_range, budget, routine_length, avoid, am_products, pm_products, total_pln`
- **Routine saved:** `event=routine_saved, timestamp, skin_type, am_products, pm_products, total_pln`

Each payload is also logged in the browser console (`[SkinMatch] Webhook payload`).

<details>
<summary>Setting up Make and Google Sheets</summary>

1. In Make, create a scenario with **Webhooks → Custom webhook** and copy its URL.
2. Put it in `config.js`: `export const MAKE_WEBHOOK_URL = 'https://hook.eu2.make.com/…';`
3. Run the quiz once while the webhook module is listening, so Make learns the fields.
4. Add **Google Sheets → Add a row** and map each field to a column with the same name, including `event`.
5. Turn the scenario on (**Scheduling: immediately as data arrives**).

`config.js` is public once the app is deployed, so anyone can see the webhook URL. Only use a webhook that writes to a sheet made for this purpose.

</details>

## Team

A student startup project for a university AI course, made by Barbara Łuć, Maja Kowalska, Barbara Kwiatkowska and Hanna Orzechowska.
