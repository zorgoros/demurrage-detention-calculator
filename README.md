# Demurrage & detention calculator

Counts the free days and the daily charges for container demurrage and detention (apart or combined) and for rail wagon idle time, from the tariff the user enters. Every date shows in the Gregorian and Persian calendars. English and Persian (right to left), with the light and dark themes of mostahub.com.

```bash
npm install
npm run dev     # http://localhost:3001
npm test        # engine tests (Node's own test runner, no packages)
npm run build
```

`npm run build:site` writes the build into `../../mostahub.com/insights/demurrage-detention-calculator/`. Run it only when the tool is approved for the site.

- `src/engine/calendar.ts`: ISO dates and Persian dates, from the browser's calendar data. Ported from mostahub.com's `assets/js/content-tools.js`.
- `src/engine/charges.ts`: one charge clock: its validation, the days counted, the price bands and the total.
- `src/form.ts`: the form state, the example tariff (invented), and parsing that also accepts Persian digits.
- `src/components/`: the form (`ClockCard`, `DateField`) and the live worksheet (`ResultSheet`: copy as text, print).
