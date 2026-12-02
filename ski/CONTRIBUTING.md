# Working on Ski Base

Ski Base is the app in this `ski/` folder, live at https://ski-base.vercel.app.
(The rest of the repository is a different app, Aventures de Pépette. Leave it alone.)

## How changes go live

1. Make your changes on your own branch (never directly on the default branch).
2. Open a pull request into the repository's **default branch**.
3. Vercel builds a preview of Ski Base for the pull request and posts the link on it.
   Try it on your phone.
4. Johann reviews and merges. Merging publishes https://ski-base.vercel.app automatically
   within a minute or two.

Only changes inside `ski/` rebuild Ski Base; changes elsewhere rebuild the other app.

## Working from a phone (Claude app)

Open **Code** in the Claude app, pick this repository, and ask for what you want, e.g.
"In the ski app, add a filter for resorts with night skiing". Ask Claude to open a pull
request when you're happy. The rest of this file is for Claude as much as for you.

## Running it on a computer

```
cd ski
npm install
```

Create `ski/.env.local` (it's ignored by git) with:

```
VITE_SUPABASE_URL=https://hffzyzdfxgppofrnhijs.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xNSj1FWclHuF5FX17Oj1Pw_1s6zWsY1
```

These two values are public (they're in the live site). Then:

- `npm run dev`: the app at http://localhost:5173, signed in with your own account.
  It uses the real database: make your own account, don't use anyone else's.
- `npx tsc -b`: type check. `npm run build`: production build into `dist/`.
- Without `.env.local` the app runs fully offline, data saved in the browser only.

## Where things are

| | |
|---|---|
| `src/App.tsx` | Shell: sign-in gate, onboarding, top bar and tabs, page routing (`#trips`, `#trip-<id>`, `#plan-<resort>`) |
| `src/screens/` | One file per page: Home, Trips, Log, Gear, Clothing, Shop, Resorts, Me (profile), Login, Onboarding, Guides |
| `src/components/` | Shared pieces: Scene (drawn mountains), GearArt (drawings), Swipe (swipe to delete), Feedback, HomePicker, ui |
| `src/data/resorts.ts` | The built-in resorts (about 100) |
| `src/lib/store.ts` | All user data: `useStore`, `upsert`, `remove`. Saves are queued and retried |
| `src/lib/cloud.ts` | Supabase sign-in and syncing each user's records |
| `src/lib/conditions.ts` | Forecast, snow history and avalanche data (Open-Meteo and the avalanche services, called from the browser) |
| `src/lib/places.ts`, `canonical.ts` | Adding places as resorts; matching resort names spelled differently |
| `supabase/migrations/` | Database changes, as SQL |
| `public/` | Static files: icons, `picks.json` (shopping picks), `snow-summary.json` |

## Rules of thumb

- **Free only.** Everything runs on free plans (Vercel Hobby, Supabase Free, Open-Meteo).
  Don't add anything that needs a paid service or a secret key in the app.
- **Database changes** go in a new file in `supabase/migrations/` and are applied by Johann.
  Every table needs row-level security so people only see their own data.
- **Phone first.** Most people use it on an iPhone. Check pages at phone width, touch
  targets big enough, nothing hidden behind the bottom tab bar.
- Keep the writing plain and short; say what a button does.
- Run `npx tsc -b` and `npm run build` before opening a pull request.
