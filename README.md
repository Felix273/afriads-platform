# AfriAds

Advertising, made clear. This is the web app for the first release: see what your ads cost and what they bring in.

> **Preview.** There is no backend yet. Sign-up is not a real login, and results are kept in the browser only.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. `npm test` runs the tests, `npm run typecheck` checks types, and `npm run build` makes a production build.

## Deployment

Cloudflare serves the site as static files, from the repository root. `wrangler.jsonc` holds the settings and builds the site itself. Every branch gets its own preview. Merging to `main` changes the live site, so do not merge until the release is ready. `npm run build`, then `npm start`, runs the same thing on your computer.

## What is here

| Path | What it does |
|---|---|
| `src/app` | Pages: homepage, sign-up, log-in and password screens, overview, campaigns, reports, add results, and a clickable preview of creating an ad |
| `src/components` | Shared interface parts, including the charts (drawn with bklit) and the spend to sales drawing (our own) |
| `DESIGN.md` | The design rules, and where they come from |
| `src/lib/import.ts` | Reads Meta Ads Manager exports (.csv, .xlsx) |
| `src/lib/metrics.ts` | All the calculations |
| `src/lib/flow.ts` | Shapes for the spend to sales drawing |
| `src/lib/ad.ts` | Rules for the Create an ad preview. Nothing is sent to any platform yet. |
| `src/lib/report.ts` | Report headline and explanations, written by fixed rules |
| `src/lib/pdf.tsx` | The branded PDF |
| `src/lib/store.ts` | Preview storage. **Replace this file's functions with API calls when the backend is ready.** |
| `public/photos` | Free Pexels photos from the brand guide. Replace with our own when we can. |
| `public/brand` | Official logo files. Do not redraw them. |

## Rules the numbers follow

- Unknown is not zero. If a source does not report sales, we show "Not available".
- Cost for each sale leaves out spend from campaigns whose sales are unknown, and says how many campaigns it covers.
- "Last 28 days" counts back from the newest day in the data.
- Changes show only when the data covers the whole earlier period.
- Rows that cover dates partly outside the period are left out, and the page says so.
- Meta's "Results" column is not read as sales, because it can mean likes or messages.
- Only Kenyan shillings are accepted. There is no currency conversion.

## Not built yet

Real accounts, the database, posting ads to Meta, TikTok and Google, Meta sync, Afri AI, the admin page, sign-in, and the privacy and terms pages.
