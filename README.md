# Vibe-Coding Usage Tracker

A browser dashboard for keeping AI coding-assistant usage and paid plans on one screen.

Each assistant in the catalog has its own plans and limits. This app is a place to record the percentage you have used, which paid tier you are on, and when that subscription ends. You type or drag the percentage yourself. Saved usage stays in `localStorage` on that browser. The page loads Outfit and Inter from Google Fonts.

## Screenshots

The numbers below were entered in a local dev session so the layout is visible. They are not an export from a provider account.

<img src="docs/dashboard.png" width="49%" alt="Dashboard with a Claude Code Pro subscription through 2027-01-15 and sample usage percentages for seven AI coding assistants"> <img src="docs/edit-mode.png" width="49%" alt="Edit mode, with drag handles, show/hide checkmarks, and the subscription tier and end date open for editing">

## Features

- Built-in catalog of seven assistants: Claude Code, Codex, Cursor, Devin, GitHub Copilot, Google Antigravity, and Replit. Each entry has tier names, a short plan note, and a link to the public page that note was taken from.
- Click the percentage to type it, or drag the bar. Under 50% the badge uses the service color, then it shifts toward amber and, near the top of the scale, toward red. A per-card reset returns that percentage to zero, with a short animation that is skipped when the system requests reduced motion.
- Each card shows how long ago its percentage last changed. Editing without changing the number keeps the old time.
- Tier segments can be sized from the weights in the catalog, or drawn at equal width. Those weights are proxies recorded in the plan notes (price, credits, or a published rate-limit ratio), including explicit placeholders where a limit is not published.
- Locked tiers show a lock. **Hide locked plans** hides a service that has no unlocked tier. Claude Code starts as **No Plan**, because every tier in its catalog entry is paid.
- Subscriptions hold one paid tier per service and an optional end date. An active subscription selects that tier on the usage card and shows how many days are left. A date in the past is marked expired, and the card falls back to the unpaid baseline.
- Edit mode shows or hides a service, reorders the list with a pointer or the keyboard, and edits or removes subscriptions. **Reset** deletes every `localStorage` key that starts with `vibe_coding_`.

## Tech stack

- TypeScript and React 18
- Vite 5
- `@dnd-kit` for reordering
- `lucide-react` icons
- One stylesheet, `src/index.css`
- Browser `localStorage` for saved state

`package.json` scripts are `dev`, `build`, and `preview`. `npm run build` typechecks with `tsc`, then builds with Vite. That build was run successfully with Node.js 22.

## Architecture

`src/main.tsx` mounts `src/App.tsx`. The app component holds the service list, the subscription list, and the two display switches, and it writes them to `localStorage`.

| Path | Role |
| --- | --- |
| `src/data/agents.ts` | Default catalog: names, colors, tiers, plan notes, and source links. Comments in the file date the plan check to 2026-11-21. |
| `src/types/usage.ts` | Types for a service, a tier, and a subscription. |
| `src/utils/subscriptions.ts` | Local dates, whether a subscription is still active, which tier is in effect, and migration of older saved tier picks into subscriptions. |
| `src/components/SubscriptionManager.tsx` | Add, edit, and remove subscriptions. |
| `src/components/ToolList.tsx` | Sortable list, the hide-locked filter, and the drag overlay. |
| `src/components/ToolCard.tsx` | Logo, percentage editor, reset, and the updated-at label. |
| `src/components/SegmentedProgressBar.tsx` | Tier segments, locks, and the draggable fill. |
| `src/components/ToolLogos.tsx` | Logos from `public/`, plus an inline Replit mark. |
| `src/index.css` | Dark theme and layout. The page uses a single compact column. |

Storage keys:

- `vibe_coding_usage_tracker_tools_v10` — order, hidden flags, and usage
- `vibe_coding_usage_tracker_subscriptions_v1` — paid tier and optional end date
- `vibe_coding_proportional_tiers`
- `vibe_coding_hide_locked_plans`

Tier display names are left out of the saved service list. On load, tier definitions are copied back from the catalog, so a catalog edit updates an existing browser. A save from before subscriptions existed is read once and turned into subscription records for any paid tier that was selected.

## Run locally

Install dependencies and start the dev server:

```bash
npm install
npm run dev
```

Vite listens on [http://localhost:3000](http://localhost:3000). The config sets `open: false`, so it does not launch a browser for you.

To typecheck and serve the production build:

```bash
npm run build
npm run preview
```

Open the app, enter a percentage on any card that has a plan, and use **Add** under Subscriptions to record a paid tier. Use the pencil to reorder or hide services. Usage you enter is stored only in that browser.

## License

The project's code is licensed under the [MIT License](LICENSE). Third-party logos and trademarks are not covered by this license.
