# Demurrage & detention calculator

A tool page for mostahub.com. It counts free days and tiered daily charges for container demurrage and detention (apart or combined) and for rail wagon idle time.
- **Compare:** several options side by side. An option can follow another option's shipment or tariff, so the same shipment can be tried under several tariffs.
- **Currencies:** totals convert into a report currency, using the day's online rates or the reader's own rates.
- **Dates:** every date shows in the Gregorian and Persian calendars.
- **Languages:** English, Persian (right to left) and Russian, one page each.

```bash
npm install
npm run dev     # http://localhost:3001 (and /fa/, /ru/)
npm test        # engine tests (Node's own test runner, no packages)
npm run build   # dist/: index.html, fa/, ru/ and assets/
```

`npm run build:site` writes the build into `../../mostahub.com/insights/demurrage-detention-calculator/`. Run it only when the tool is approved for the site.

Exchange rates come from the site's own `/api/rates` (`mostahub.com/netlify/functions/rates.mjs`, which fetches ExchangeRate-API's open access rates), so the page calls only its own site and the CSP needs no new host. In dev, `vite.config.ts` proxies `/api/rates` to the same source.

## How it fits the site
- **Shared frame:** the page uses the site's own frame and is not bundled with it.
  - `assets/css/*` and `assets/js/insights-prefs.js`, `scenes.js`, `insights-post.js` and `insights-world.js` are linked with `vite-ignore`, so the build leaves those tags as they are.
  - In dev, `vite.config.ts` serves `/assets/*` read-only from `../../mostahub.com/assets`, so the dev pages look exactly like the site.
- **Markup:** the same as the site's tool pages (the SMGS page is the model).
  - The `.bench` holds the form panel and the `.brief-col` with the paper `.sheet`.
  - `src/theme.css` keeps this page's colours and its own parts.
- **Island:** `src/world.ts` draws the port with `Scenes.kit` and moves it with `InsightsWorld.mount`. The day scrubber moves the container or wagon, and the day posts light up green for free days, then in the bands' colours.
- **Language:** each HTML page sets `<html lang>` and the app reads it. The site's Settings button switches between pages.

## Code
- `src/engine/`: pure and tested.
  - `calendar.ts`: ISO dates and Persian dates, ported from the site's `content-tools.js`.
  - `charges.ts`: one clock (validation, days, bands, total, running cost).
  - `money.ts`: rates and conversion through USD.
- `src/cases.ts`: options and the links between them (`resolve`, `setLink` and `removeOption`; links never chain), and the invented example.
- `src/model.ts`: what the page shows for each option.
- `src/components/`: the form fields, the date field in both calendars, the rates panel, the day player and the worksheet.
- `index.html`, `fa/index.html`, `ru/index.html`: the static words, the sources and the frame.
